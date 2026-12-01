"""Reading the previous data and writing src/data/warn/{notices,companies,changes}.json + revisions.csv.

JSON arrays are written one record per line, keys sorted, so daily diffs stay small and
readable. Files are written to a temp name and renamed, so a crash never leaves half a file.
"""

from __future__ import annotations

import csv
import datetime as dt
import json
import os
from typing import Dict, List, Optional, Tuple

from . import config

SCHEMA_VERSION = 1

# Fields written for each notice (internal helpers like slug_base stay out of the output).
NOTICE_FIELDS = (
    "notice_id",
    "state",
    "company_as_filed",
    "company_canonical",
    "company_key",
    "match_key",
    "slug_base",
    "company_slug",
    "dba",
    "location_as_filed",
    "city",
    "county",
    "employees_affected",
    "employees_max",
    "notice_date",
    "notice_date_precision",
    "effective_date",
    "notice_type",
    "closure",
    "source_name",
    "source_url",
    "origin",
    "first_seen",
    "last_seen",
    "status",
    "url_key",
    "url_aliases",
    "previous_ids",
    "filings",
    "updated_on",
    "indexable",
    "not_indexable_reasons",
    "indexed_since",
    "layoffsfyi",
    "tech",
)

REVISION_COLUMNS = ("run_date", "notice_id", "state", "company_key", "field", "old_value", "new_value", "origin")


def _read_json(path: str) -> Optional[dict]:
    if not os.path.isfile(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_previous(data_dir: str, fixture_run: bool = False) -> Tuple[List[dict], List[dict], List[dict], dict, bool]:
    """(notices, companies, changes, meta, reset). Real runs never build on fixture data and
    fixture runs never build on real data: `reset` is True when the old data was the other kind."""
    notices = _read_json(os.path.join(data_dir, "notices.json")) or {}
    companies = _read_json(os.path.join(data_dir, "companies.json")) or {}
    changes = _read_json(os.path.join(data_dir, "changes.json")) or {}
    meta = notices.get("meta") or {}
    if notices and bool(meta.get("fixture")) != fixture_run:
        return [], [], [], {}, True
    return notices.get("notices") or [], companies.get("companies") or [], changes.get("changes") or [], meta, False


def build_companies(notices: List[dict], previous: List[dict], today: dt.date) -> List[dict]:
    prev_by_slug = {c["company_slug"]: c for c in previous if c.get("company_slug")}
    groups: Dict[str, List[dict]] = {}
    for n in notices:
        groups.setdefault(n["company_slug"], []).append(n)
    out = []
    for slug in sorted(groups):
        members = sorted(groups[slug], key=lambda n: (n.get("notice_date") or n.get("effective_date") or ""), reverse=True)
        counts: Dict[str, int] = {}
        for m in members:
            counts[m["state"]] = counts.get(m["state"], 0) + 1
        names: Dict[str, int] = {}
        for m in members:
            names[m["company_canonical"]] = names.get(m["company_canonical"], 0) + 1
        display = sorted(names, key=lambda s: (-names[s], s))[0]
        prev = prev_by_slug.get(slug) or {}
        company = {
            "company_slug": slug,
            "company_key": members[0]["company_key"],
            "company_canonical": display,
            "names_as_filed": sorted({m["company_as_filed"] for m in members}),
            "states": sorted(counts),
            "primary_state": sorted(counts, key=lambda s: (-counts[s], s))[0],
            "notice_ids": [m["notice_id"] for m in members],
            "notice_count": len(members),
            "latest_notice_date": max((m.get("notice_date") or "" for m in members), default="") or None,
            "latest_effective_date": max((m.get("effective_date") or "" for m in members), default="") or None,
            "first_seen": min(m.get("first_seen") or "" for m in members) or None,
            "updated_on": max(m.get("updated_on") or "" for m in members) or None,
            "indexable": any(m.get("indexable") for m in members),
            "layoffsfyi": next((m.get("layoffsfyi") for m in members if m.get("layoffsfyi")), None),
            "tech": any(m.get("tech") for m in members),
        }
        if prev:
            # A company page changes when its notice list or indexing does, not only its facts.
            if prev.get("indexable") != company["indexable"] or prev.get("notice_ids") != company["notice_ids"]:
                company["updated_on"] = max(company["updated_on"] or "", today.isoformat())
            else:
                company["updated_on"] = max(company["updated_on"] or "", prev.get("updated_on") or "") or None
        out.append(company)
    return out


def _write_records(path: str, meta: dict, key: str, records: List[dict]) -> None:
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write('{\n"meta": %s,\n"%s": [\n' % (json.dumps(meta, sort_keys=True, ensure_ascii=False), key))
        for i, rec in enumerate(records):
            f.write(json.dumps(rec, sort_keys=True, ensure_ascii=False))
            f.write(",\n" if i < len(records) - 1 else "\n")
        f.write("]\n}\n")
    os.replace(tmp, path)


def notice_record(n: dict) -> dict:
    rec = {k: n.get(k) for k in NOTICE_FIELDS}
    rec["url_aliases"] = rec.get("url_aliases") or []
    rec["previous_ids"] = rec.get("previous_ids") or []
    rec["not_indexable_reasons"] = rec.get("not_indexable_reasons") or []
    rec["closure"] = bool(rec.get("closure"))
    rec["tech"] = bool(rec.get("tech"))
    return rec


def trim_changes(changes: List[dict], today: dt.date) -> List[dict]:
    cutoff = (today - dt.timedelta(days=config.CHANGES_KEEP_DAYS)).isoformat()
    kept = [c for c in changes if (c.get("date") or "") >= cutoff]
    kept.sort(key=lambda c: (c.get("date") or "", c.get("notice_id") or "", c.get("kind") or ""), reverse=True)
    return kept[: config.CHANGES_MAX]


def write_all(data_dir: str, meta: dict, notices: List[dict], companies: List[dict], changes: List[dict], revisions: List[dict]) -> None:
    os.makedirs(data_dir, exist_ok=True)
    small_meta = {k: meta[k] for k in ("schema_version", "fixture", "generated_on", "data_changed_on") if k in meta}
    _write_records(os.path.join(data_dir, "notices.json"), meta, "notices", [notice_record(n) for n in notices])
    _write_records(os.path.join(data_dir, "companies.json"), small_meta, "companies", companies)
    _write_records(os.path.join(data_dir, "changes.json"), small_meta, "changes", changes)

    rev_path = os.path.join(data_dir, "revisions.csv")
    new_file = not os.path.isfile(rev_path)
    with open(rev_path, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=REVISION_COLUMNS, extrasaction="ignore")
        if new_file:
            writer.writeheader()
        for row in revisions:
            writer.writerow(row)
