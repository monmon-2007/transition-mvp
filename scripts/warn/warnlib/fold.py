"""Turn raw rows into notices: drop duplicates, prefer state-direct rows, fold amendments."""

from __future__ import annotations

import datetime as dt
import re
from typing import Dict, Iterable, List, Optional, Tuple

from . import config
from .dates import to_date
from .names import canonical_name, company_key, location_key, match_key, short_hash, slug_base
from .records import ORIGIN_FEED, ORIGIN_STATE, RawNotice, is_closure

_ADDITIONAL = re.compile(r"\badditional\b", re.I)


def loc_key(row: RawNotice) -> str:
    return location_key(row.city, row.location_as_filed, row.county)


def dedupe(rows: Iterable[RawNotice]) -> List[RawNotice]:
    """Exact repeats (same source, company, place, dates and count) collapse to one."""
    seen = set()
    out = []
    for r in rows:
        key = (r.origin, r.state, company_key(r.company_as_filed), loc_key(r), r.notice_date, r.effective_date, r.employees, (r.notice_type or "").lower())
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
        members = sorted(groups[key], key=lambda r: (r.anchor_date or "", r.origin != ORIGIN_STATE, r.effective_date or ""))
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


def filing_record(r: RawNotice) -> dict:
    return {
        "company_as_filed": r.company_as_filed,
        "location_as_filed": r.location_as_filed,
        "notice_date": r.notice_date,
        "notice_date_precision": r.notice_precision,
        "effective_date": r.effective_date,
        "employees_affected": r.employees,
        "notice_type": r.notice_type,
        "origin": r.origin,
    }


def build_notice(cluster: List[RawNotice]) -> dict:
    """One notice per cluster. Headline facts come from the latest filing (falling back to
    earlier ones), except a count filed as "additional employees", which keeps the earlier count.
    Gates use the largest count filed (`employees_max`)."""
    first, latest = cluster[0], cluster[-1]
    state = first.state
    st = config.STATES.get(state, {})
    counts = [r.employees for r in cluster if r.employees is not None]
    employees = latest.employees
    if employees is None or (_ADDITIONAL.search(latest.notice_type or "") and len(cluster) > 1):
        employees = next((r.employees for r in reversed(cluster[:-1]) if r.employees is not None and not _ADDITIONAL.search(r.notice_type or "")), employees)
    if employees is None:
        employees = _latest(cluster, "employees")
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
        "dba": _latest(cluster, "dba"),
        "location_as_filed": _latest(cluster, "location_as_filed"),
        "city": _latest(cluster, "city"),
        "county": _latest(cluster, "county"),
        "employees_affected": employees,
        "employees_max": max(counts) if counts else None,
        "notice_date": notice_date,
        "notice_date_precision": precision,
        "effective_date": _latest(cluster, "effective_date"),
        "notice_type": _latest(cluster, "notice_type"),
        "closure": any(is_closure(r.notice_type) for r in cluster),
        "source_name": st.get("agency", state),
        "source_url": st.get("warn_url", ""),
        "origin": origin,
        "filings": [filing_record(r) for r in cluster],
    }


def in_window(notice: dict, today: dt.date, window_days: int = config.WINDOW_DAYS) -> bool:
    """Keeps notices whose latest date is within the window and not absurdly far ahead."""
    dates = [to_date(notice.get("notice_date")), to_date(notice.get("effective_date"))]
    dates = [d for d in dates if d]
    if not dates:
        return False
    newest = max(dates)
    return (today - newest).days <= window_days and (newest - today).days <= 3 * 365
