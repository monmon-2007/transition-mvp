"""Merge this run's notices with the previous data: stable ids, URLs and slugs, statuses,
the change log and field-level revisions.

`last_seen` is written only when something about the notice changes (or it drops out of
its source), so an unchanged day doesn't rewrite every record. The daily "last checked"
date for current notices is the source's `last_success` in meta.
"""

from __future__ import annotations

import datetime as dt
from typing import Dict, Iterable, List, Optional, Set, Tuple

from . import config
from .dates import to_date
from .names import assign_slug, place_slug
from .records import ORIGIN_FEED

# Facts whose change counts as a data change (updated_on, revisions, lastmod).
TRACKED_FIELDS = (
    "company_as_filed",
    "dba",
    "location_as_filed",
    "city",
    "county",
    "employees_affected",
    "notice_date",
    "notice_date_precision",
    "effective_date",
    "notice_type",
    "closure",
    "source_name",
    "source_url",
    "origin",
)


def source_key(notice: dict) -> str:
    return "warn-feed" if notice.get("origin") == ORIGIN_FEED else "state-direct:%s" % notice["state"]


def base_url_key(notice: dict) -> str:
    st = notice["state"].lower()
    if notice.get("effective_date"):
        return "%s-%s" % (st, notice["effective_date"])
    return "%s-notice-%s" % (st, notice.get("notice_date") or "undated")


def _filings_signature(notice: dict) -> list:
    return [(f.get("notice_date"), f.get("effective_date"), f.get("employees_affected"), f.get("notice_type")) for f in notice.get("filings") or []]


def _amendments(notice: dict) -> int:
    return sum(1 for f in notice.get("filings") or [] if f.get("relation") == "amendment")


def _filing_keys(n: dict) -> list:
    """Exact filings, for finding one that moved between notices. The county keeps apart a chain's
    stores that share dates and counts."""
    return [
        (n["state"], n.get("company_key"), n.get("city"), n.get("county"), f.get("notice_date"), f.get("effective_date"), f.get("employees_affected"))
        for f in n.get("filings") or []
    ]


def _absorb(home: dict, prev: dict, run: str, out: "MergeResult") -> None:
    urls = set(home.get("url_aliases") or []) | set(prev.get("url_aliases") or []) | {prev.get("url_key")}
    home["url_aliases"] = sorted(u for u in urls if u and u != home.get("url_key"))
    home["previous_ids"] = sorted(set((home.get("previous_ids") or []) + (prev.get("previous_ids") or []) + [prev["notice_id"]]))
    home["first_seen"] = min(home.get("first_seen") or run, prev.get("first_seen") or run)
    home["updated_on"] = home["last_seen"] = run
    out.revisions.append(_revision(prev, run, "merged", prev["notice_id"], home["notice_id"]))


def _match_tuple(n: dict) -> Set[Tuple[str, str, str, str]]:
    keys = set()
    if n.get("notice_date"):
        keys.add((n["state"], n.get("match_key") or "", "n", n["notice_date"]))
    if n.get("effective_date"):
        keys.add((n["state"], n.get("match_key") or "", "e", n["effective_date"]))
    return keys


class MergeResult:
    def __init__(self):
        self.notices: List[dict] = []
        self.changes: List[dict] = []
        self.revisions: List[dict] = []


def merge(
    current: List[dict],
    previous: List[dict],
    today: dt.date,
    healthy_sources: Set[str],
    previous_companies: Iterable[dict] = (),
    covers_from: Optional[Dict[str, str]] = None,
) -> MergeResult:
    """`healthy_sources`: source keys fetched successfully this run with a plausible row count.
    Previous notices from those sources that are missing now become "no-longer-listed";
    previous notices from other sources are carried forward unchanged, as are notices older than
    `covers_from[source]`, where the source's list starts (New York's dashboard
    lists one calendar year, so last year's notices leave it without being withdrawn)."""
    run = today.isoformat()
    out = MergeResult()
    prev_by_id = {n["notice_id"]: n for n in previous}
    prev_by_match: Dict[Tuple[str, str, str, str], List[dict]] = {}
    for n in previous:
        for k in _match_tuple(n):
            prev_by_match.setdefault(k, []).append(n)

    current_ids = {n["notice_id"] for n in current}
    claimed: Set[str] = set()
    merged: List[dict] = []
    for n in current:
        prev = prev_by_id.get(n["notice_id"])
        if prev is None:
            # Same filing under a new id (e.g. a feed row now replaced by the state's own row).
            # A chain closing stores statewide shares dates, so counties must not contradict.
            candidates = [c for k in sorted(_match_tuple(n)) for c in prev_by_match.get(k, [])]
            prev = next(
                (
                    c
                    for c in candidates
                    if c["notice_id"] not in claimed
                    and c["notice_id"] not in current_ids
                    and c.get("company_key") == n.get("company_key")
                    and (not c.get("county") or not n.get("county") or c["county"] == n["county"])
                ),
                None,
            )
        if prev is not None and prev["notice_id"] in claimed:
            prev = None
        if prev is not None:
            claimed.add(prev["notice_id"])
        merged.append(_merge_one(n, prev, run, out))

    # Previous notices not present this run.
    by_filing: Dict[tuple, dict] = {}
    for n in merged:
        for k in _filing_keys(n):
            by_filing.setdefault(k, n)
    for prev in previous:
        if prev["notice_id"] in claimed:
            continue
        # Still filed, now as one of the sites on another notice: its URL redirects there.
        home = next((by_filing[k] for k in _filing_keys(prev) if k in by_filing), None)
        if home is not None and prev.get("status") != "no-longer-listed":
            _absorb(home, prev, run, out)
            continue
        starts = (covers_from or {}).get(source_key(prev)) or ""
        covered = (prev.get("notice_date") or prev.get("effective_date") or "") >= starts
        if source_key(prev) in healthy_sources and covered:
            if prev.get("status") != "no-longer-listed":
                gone = dict(prev, status="no-longer-listed", last_seen=prev.get("last_seen") or run, updated_on=run)
                out.changes.append(_change(gone, run, "no-longer-listed"))
                out.revisions.append(_revision(gone, run, "status", prev.get("status"), "no-longer-listed"))
                merged.append(gone)
            else:
                merged.append(prev)
        else:
            merged.append(prev)

    # Prune: long-gone notices and notices that aged out of the window.
    kept = []
    for n in merged:
        last = to_date(n.get("last_seen")) or today
        if n.get("status") == "no-longer-listed" and (today - last).days > config.NO_LONGER_LISTED_KEEP_DAYS:
            out.revisions.append(_revision(n, run, "removed", n.get("status"), "removed (no longer listed for %d days)" % config.NO_LONGER_LISTED_KEEP_DAYS))
            out.changes.append(_change(n, run, "removed"))
            continue
        newest = max([d for d in (to_date(n.get("notice_date")), to_date(n.get("effective_date"))) if d] or [today])
        if (today - newest).days > config.WINDOW_DAYS:
            out.revisions.append(_revision(n, run, "removed", None, "removed (older than %d days)" % config.WINDOW_DAYS))
            continue
        kept.append(n)

    assign_company_slugs(kept, previous_companies)
    assign_url_keys(kept, previous)
    out.notices = sorted(kept, key=lambda n: (n["company_slug"], n["url_key"]))
    # Changes were recorded before slugs and URL keys existed for new notices; fill them in now.
    for c in out.changes:
        ref = c.pop("_ref")
        c["company_slug"] = ref.get("company_slug")
        c["url_key"] = ref.get("url_key")
    return out


def _merge_one(n: dict, prev: Optional[dict], run: str, out: MergeResult) -> dict:
    # More than one filing isn't enough: most are further sites or rounds, not corrections.
    status = "amended" if _amendments(n) else "current"
    merged = dict(n, status=status)
    if prev is None:
        merged.update(first_seen=run, last_seen=run, updated_on=run, url_aliases=[], indexed_since=None)
        out.changes.append(_change(merged, run, "added"))
        out.revisions.append(_revision(merged, run, "added", None, merged.get("employees_affected")))
        return merged

    merged["first_seen"] = prev.get("first_seen") or run
    merged["indexed_since"] = prev.get("indexed_since")
    merged["url_aliases"] = list(prev.get("url_aliases") or [])
    # Keep the URL and company page the notice already has.
    if prev.get("url_key"):
        merged["url_key"] = prev["url_key"]
    if prev.get("company_slug"):
        merged["company_slug_prev"] = prev["company_slug"]
    # Kept on every run, not only when the id changes: the page's change history is looked up by them.
    merged["previous_ids"] = sorted(set((prev.get("previous_ids") or []) + [prev["notice_id"]]) - {n["notice_id"]})

    changed = {}
    for fld in TRACKED_FIELDS:
        if prev.get(fld) != merged.get(fld):
            changed[fld] = [prev.get(fld), merged.get(fld)]
            out.revisions.append(_revision(merged, run, fld, prev.get(fld), merged.get(fld)))
    filings_changed = _filings_signature(prev) != _filings_signature(merged)
    relisted = prev.get("status") == "no-longer-listed"

    if changed or filings_changed or relisted:
        merged["updated_on"] = run
        merged["last_seen"] = run
        if relisted:
            out.changes.append(_change(merged, run, "relisted"))
        elif filings_changed and _amendments(merged) > _amendments(prev) and "relation" in (prev.get("filings") or [{}])[0]:
            out.changes.append(_change(merged, run, "amended", changed))
        else:
            out.changes.append(_change(merged, run, "updated", changed))
    else:
        merged["updated_on"] = prev.get("updated_on") or run
        merged["last_seen"] = prev.get("last_seen") or run
    return merged


def _change(n: dict, run: str, kind: str, fields: Optional[dict] = None) -> dict:
    change = {
        "date": run,
        "kind": kind,
        "notice_id": n["notice_id"],
        "state": n["state"],
        "company_key": n.get("company_key"),
        "_ref": n,
    }
    if fields:
        change["fields"] = fields
    return change


def _revision(n: dict, run: str, fld: str, old, new) -> dict:
    return {
        "run_date": run,
        "notice_id": n["notice_id"],
        "state": n["state"],
        "company_key": n.get("company_key"),
        "field": fld,
        "old_value": "" if old is None else str(old),
        "new_value": "" if new is None else str(new),
        "origin": n.get("origin"),
    }


def assign_company_slugs(notices: List[dict], previous_companies: Iterable[dict]) -> None:
    """One slug per company identity, stable across runs; collisions get the state appended."""
    taken: Dict[str, str] = {}  # slug -> company_key
    by_key: Dict[str, str] = {}
    for c in previous_companies:
        if c.get("company_key") and c.get("company_slug"):
            by_key[c["company_key"]] = c["company_slug"]
            taken[c["company_slug"]] = c["company_key"]
    for n in notices:
        prev_slug = n.pop("company_slug_prev", None)
        if prev_slug and n["company_key"] not in by_key and taken.get(prev_slug) in (None, n["company_key"]):
            by_key[n["company_key"]] = prev_slug
            taken[prev_slug] = n["company_key"]

    groups: Dict[str, List[dict]] = {}
    for n in notices:
        groups.setdefault(n["company_key"], []).append(n)

    def order(key: str):
        members = groups[key]
        return (min(m.get("first_seen") or "" for m in members), -len(members), key)

    for key in sorted(groups, key=order):
        slug = by_key.get(key)
        if not slug:
            members = groups[key]
            counts: Dict[str, int] = {}
            for m in members:
                counts[m["state"]] = counts.get(m["state"], 0) + 1
            primary = sorted(counts, key=lambda s: (-counts[s], s))[0]
            base = next((m["slug_base"] for m in members if m.get("slug_base")), None) or members[0].get("company_slug") or "company"
            slug = assign_slug(base, primary, taken)
            by_key[key] = slug
            taken[slug] = key
        for m in groups[key]:
            m["company_slug"] = slug


def assign_url_keys(notices: List[dict], previous: List[dict]) -> None:
    """'{state}-{effective date}' per company; on a clash the city is appended, then -2, -3."""
    used: Dict[str, Set[str]] = {}
    for n in notices:
        if n.get("url_key"):
            used.setdefault(n["company_slug"], set()).add(n["url_key"])
    pending = [n for n in notices if not n.get("url_key")]
    pending.sort(key=lambda n: (n["company_slug"], n.get("first_seen") or "", n.get("notice_date") or "", n["notice_id"]))
    for n in pending:
        keys = used.setdefault(n["company_slug"], set())
        base = base_url_key(n)
        candidate = base
        if candidate in keys:
            city = place_slug(n.get("city") or n.get("location_as_filed"))
            candidate = "%s-%s" % (base, city) if city else base
            i = 2
            while candidate in keys:
                candidate = "%s-%d" % (base, i)
                i += 1
        n["url_key"] = candidate
        keys.add(candidate)
