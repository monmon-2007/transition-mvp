"""Turn raw rows into notices: drop duplicates, prefer state-direct rows, fold amendments."""

from __future__ import annotations

import datetime as dt
import re
from typing import Dict, Iterable, List, Optional, Tuple

from . import config
from .dates import to_date
from .names import canonical_name, company_key, location_key, match_key, short_hash, slug_base
from .records import ORIGIN_FEED, ORIGIN_STATE, RawNotice, is_closure, is_rescinded

_ADDITIONAL = re.compile(r"\badditional\b", re.I)
_AMENDED = re.compile(r"\b(?:amend|revis|updat|correct)", re.I)
_STREET_WORDS = {
    "street": "st", "road": "rd", "avenue": "ave", "av": "ave", "boulevard": "blvd", "parkway": "pkwy", "drive": "dr", "lane": "ln",
    "court": "ct", "place": "pl", "highway": "hwy", "suite": "ste", "north": "n", "south": "s", "east": "e", "west": "w", "floor": "fl",
}  # fmt: skip


def site_key(row: RawNotice) -> str:
    """'13606 Gun Club Road, Wasco' == '13606 Gun Club Rd Wasco'. Empty when no address was filed."""
    words = re.sub(r"[^a-z0-9]+", " ", (row.site_address or "").lower()).split()
    return " ".join(_STREET_WORDS.get(w, w) for w in words)


def loc_key(row: RawNotice) -> str:
    return location_key(row.city, row.location_as_filed, row.county)


def dedupe(rows: Iterable[RawNotice]) -> List[RawNotice]:
    """Exact repeats (same source, company, place, dates and count) collapse to one."""
    seen = set()
    out = []
    for r in rows:
        key = (r.origin, r.state, company_key(r.company_as_filed), loc_key(r), site_key(r), r.notice_date, r.effective_date, r.employees, (r.notice_type or "").lower())
        if key in seen:
            continue
        seen.add(key)
        out.append(r)
    return out


def prefer_state_direct(rows: List[RawNotice]) -> Tuple[List[RawNotice], int]:
    """Drops WARN Feed rows that match a state-direct row (same state, company and a shared date)."""
    direct_keys = set()
    for r in rows:
        if r.origin == ORIGIN_STATE:
            mk = match_key(r.company_as_filed)
            if r.notice_date:
                direct_keys.add((r.state, mk, "n", r.notice_date))
            if r.effective_date:
                direct_keys.add((r.state, mk, "e", r.effective_date))
    kept, dropped = [], 0
    for r in rows:
        if r.origin == ORIGIN_FEED:
            mk = match_key(r.company_as_filed)
            if (r.notice_date and (r.state, mk, "n", r.notice_date) in direct_keys) or (
                r.effective_date and (r.state, mk, "e", r.effective_date) in direct_keys
            ):
                dropped += 1
                continue
        kept.append(r)
    return kept, dropped


def fold(rows: List[RawNotice], window_days: int = config.FOLD_WINDOW_DAYS) -> List[List[RawNotice]]:
    """Clusters filings by state, company and place, each within `window_days` of the cluster's first filing."""
    groups: Dict[Tuple[str, str, str], List[RawNotice]] = {}
    for r in rows:
        groups.setdefault((r.state, company_key(r.company_as_filed), loc_key(r)), []).append(r)
    clusters: List[List[RawNotice]] = []
    for key in sorted(groups):
        members = sorted(groups[key], key=lambda r: (r.anchor_date or "", r.origin != ORIGIN_STATE, r.effective_date or "", r.received_date or ""))
        current: List[RawNotice] = []
        start: Optional[dt.date] = None
        for r in members:
            d = to_date(r.anchor_date)
            if current and start and d and (d - start).days <= window_days:
                current.append(r)
                continue
            if current:
                clusters.append(current)
            current, start = [r], d
        if current:
            clusters.append(current)
    return clusters


def _latest(cluster: List[RawNotice], attr: str):
    for r in reversed(cluster):
        value = getattr(r, attr)
        if value not in (None, ""):
            return value
    return None


def _replaces(later: RawNotice, earlier: RawNotice) -> bool:
    """Whether `later` restates `earlier` rather than adding people to it. States don't label this,
    so it takes the same site, a later filing, and either the same layoff date or the same count.
    Two rows on one notice, two addresses, or a new date with a new count are separate layoffs."""
    a, b = site_key(earlier), site_key(later)
    if a and b and a != b:
        return False
    if _AMENDED.search(later.notice_type or "") or is_rescinded(later.notice_type):
        return True
    if is_closure(later.notice_type) != is_closure(earlier.notice_type):
        return False
    when = lambda r: (r.notice_date or "", r.received_date or "")  # noqa: E731
    if when(later) <= when(earlier):
        return False
    return later.effective_date == earlier.effective_date or later.employees == earlier.employees


def count_cluster(cluster: List[RawNotice]) -> Tuple[Optional[int], Optional[int], List[str]]:
    """(people affected now, the most at any point, how each filing relates to the ones before it).
    Sites and rounds add up; an amendment replaces the filing it restates."""
    lines: List[Tuple[RawNotice, Optional[int]]] = []
    relations: List[str] = []
    total: Optional[int] = None
    peak: Optional[int] = None
    for i, r in enumerate(cluster):
        match = next((j for j in reversed(range(len(lines))) if _replaces(r, lines[j][0])), None)
        if match is not None:
            earlier = lines[match][1]
            keep = r.employees is None or (earlier is not None and _ADDITIONAL.search(r.notice_type or ""))
            lines[match] = (r, earlier if keep else r.employees)
            relations.append("amendment")
        else:
            known_site = any(site_key(x) == site_key(r) for x, _ in lines)
            relations.append("original" if i == 0 else "additional-round" if known_site else "additional-site")
            lines.append((r, r.employees))
        counts = [n for _, n in lines if n is not None]
        total = sum(counts) if counts else None
        # Rows of one notice arrive together, so only the total after the last of them counts.
        last_of_notice = i + 1 == len(cluster) or cluster[i + 1].anchor_date != r.anchor_date
        if last_of_notice and total is not None:
            peak = total if peak is None else max(peak, total)
    return total, peak, relations


def filing_record(r: RawNotice, relation: str = "original") -> dict:
    return {
        "company_as_filed": r.company_as_filed,
        "location_as_filed": r.location_as_filed,
        "site_address": r.site_address,
        "relation": relation,
        "notice_date": r.notice_date,
        "notice_date_precision": r.notice_precision,
        "effective_date": r.effective_date,
        "employees_affected": r.employees,
        "notice_type": r.notice_type,
        "origin": r.origin,
    }


def build_notice(cluster: List[RawNotice]) -> dict:
    """One notice per cluster. Headline facts come from the latest filing (falling back to
    earlier ones); the count comes from count_cluster. Gates use the largest total (`employees_max`)."""
    first = cluster[0]
    state = first.state
    st = config.STATES.get(state, {})
    employees, peak, relations = count_cluster(cluster)
    names = {r.dba for r in cluster if r.dba}  # sites under different names: show none
    origin = ORIGIN_STATE if any(r.origin == ORIGIN_STATE for r in cluster) else ORIGIN_FEED
    # The notice date shown is the original filing's; amendments are listed as filings.
    dated = next((r for r in cluster if r.notice_date), None)
    notice_date = dated.notice_date if dated else None
    precision = dated.notice_precision if dated else None
    return {
        "notice_id": short_hash(state, company_key(first.company_as_filed), loc_key(first), first.anchor_date),
        "state": state,
        "company_as_filed": first.company_as_filed,
        "company_canonical": canonical_name(first.company_as_filed),
        "company_key": company_key(first.company_as_filed),
        "match_key": match_key(first.company_as_filed),
        "slug_base": slug_base(first.company_as_filed),
        "dba": next(iter(names)) if len(names) == 1 else None,
        # Without a filed place, one shared street address is the location; several sites are listed in filings.
        "location_as_filed": _latest(cluster, "location_as_filed") or (cluster[-1].site_address if len({site_key(r) for r in cluster}) == 1 else None),
        "city": _latest(cluster, "city"),
        "county": _latest(cluster, "county"),
        "employees_affected": employees,
        "employees_max": peak,
        "notice_date": notice_date,
        "notice_date_precision": precision,
        "effective_date": _latest(cluster, "effective_date"),
        "notice_type": _latest(cluster, "notice_type"),
        "closure": any(is_closure(r.notice_type) for r in cluster),
        "source_name": st.get("agency", state),
        "source_url": st.get("warn_url", ""),
        "origin": origin,
        "filings": [filing_record(r, rel) for r, rel in zip(cluster, relations)],
    }


def in_window(notice: dict, today: dt.date, window_days: int = config.WINDOW_DAYS) -> bool:
    """Keeps notices whose latest date is within the window and not absurdly far ahead."""
    dates = [to_date(notice.get("notice_date")), to_date(notice.get("effective_date"))]
    dates = [d for d in dates if d]
    if not dates:
        return False
    newest = max(dates)
    return (today - newest).days <= window_days and (newest - today).days <= 3 * 365
