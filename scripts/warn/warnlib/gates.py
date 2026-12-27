"""Indexing gates (report edge 19) and the indexed-URL budget.

A notice page may be indexed only if: its state is one of the six; 50+ employees were
filed or it's a closure; the notice date is within 18 months; it has an effective date
(so the deadline block can render); it's still listed; and no override removes it.
The site adds two render-time conditions on top (the state's rule block exists and
the state is open), so `indexable` here is necessary, not sufficient.

The budget goes to open states first. Within them, layoffs that haven't happened yet come
first, largest first: those are the people looking for answers now. Then already-indexed pages
keep their place, most recent layoff first, so the layoffs furthest in the past drop out for
new ones, not those of a few weeks ago whose deadlines are still running.
"""

from __future__ import annotations

import csv
import datetime as dt
import os
from typing import Dict, Iterable, List, Optional, Set

from . import config
from .dates import add_months, to_date


def gate_reasons(n: dict, today: dt.date, overrides: Optional[Dict[str, str]] = None) -> List[str]:
    reasons = []
    if n["state"] not in config.STATES:
        reasons.append("state-not-covered")
    if not ((n.get("employees_max") or 0) >= config.INDEX_MIN_EMPLOYEES or n.get("closure")):
        reasons.append("under-%d-and-not-closure" % config.INDEX_MIN_EMPLOYEES)
    notice = to_date(n.get("notice_date"))
    if notice is None:
        reasons.append("no-notice-date")
    elif notice < add_months(today, -config.INDEX_NOTICE_MAX_AGE_MONTHS):
        reasons.append("notice-older-than-%d-months" % config.INDEX_NOTICE_MAX_AGE_MONTHS)
    if not n.get("effective_date"):
        reasons.append("no-effective-date")
    if n.get("status") == "no-longer-listed":
        reasons.append("no-longer-listed")
    path = notice_path(n)
    if overrides and (path in overrides or company_path(n["company_slug"]) in overrides):
        reasons.append("override: %s" % (overrides.get(path) or overrides.get(company_path(n["company_slug"]))))
    return reasons


def notice_path(n: dict) -> str:
    return "/layoffs/%s/%s" % (n["company_slug"], n["url_key"])


def company_path(slug: str) -> str:
    return "/layoffs/%s" % slug


def apply_gates(
    notices: List[dict],
    today: dt.date,
    budget: int = config.INDEX_URL_BUDGET,
    fixed_urls: int = config.INDEX_FIXED_URLS,
    overrides: Optional[Dict[str, str]] = None,
) -> Dict[str, int]:
    """Sets indexable, not_indexable_reasons and indexed_since on every notice. Returns counts."""
    run = today.isoformat()
    for n in notices:
        n["not_indexable_reasons"] = gate_reasons(n, today, overrides)
        n["indexable"] = False

    eligible = [n for n in notices if not n["not_indexable_reasons"]]

    def priority(n: dict) -> tuple:
        effective = to_date(n.get("effective_date"))
        upcoming = effective is not None and effective >= today
        return (
            n["state"] not in config.OPEN_STATES,
            not upcoming,
            -(n.get("employees_max") or 0) if upcoming else 0,
            n.get("indexed_since") is None,  # already indexed first: no churn
            not n.get("tech"),  # then companies hand-annotated from layoffs.fyi
            -(effective or dt.date.min).toordinal(),
            -(to_date(n.get("notice_date")) or dt.date.min).toordinal(),
            -(n.get("employees_max") or 0),
            n["notice_id"],
        )

    eligible.sort(key=priority)
    remaining = max(0, budget - fixed_urls)
    companies: Set[str] = set()
    for n in eligible:
        cost = 1 + (0 if n["company_slug"] in companies else 1)
        if cost > remaining:
            n["not_indexable_reasons"] = ["over-index-budget"]
            continue
        remaining -= cost
        companies.add(n["company_slug"])
        n["indexable"] = True

    for n in notices:
        if n["indexable"]:
            n["indexed_since"] = n.get("indexed_since") or run
        else:
            n["indexed_since"] = None
    indexed = sum(1 for n in notices if n["indexable"])
    return {"indexable_notices": indexed, "indexable_companies": len(companies), "eligible": len(eligible)}


# ── Hand-maintained inputs ─────────────────────────────────────────────────────


def load_overrides(path: str) -> Dict[str, str]:
    """index_overrides.csv: url_path,action,reason,date. Only action=noindex is supported."""
    if not os.path.isfile(path):
        return {}
    out = {}
    with open(path, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            url = (row.get("url_path") or "").strip().rstrip("/")
            if url and (row.get("action") or "").strip().lower() == "noindex":
                out[url] = (row.get("reason") or "noindex").strip()
    return out


def load_annotations(path: str) -> Dict[str, dict]:
    """layoffsfyi_annotations.csv: company_slug,industry,layoffsfyi_url,note,checked_on (hand-curated)."""
    if not os.path.isfile(path):
        return {}
    out = {}
    with open(path, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            slug = (row.get("company_slug") or "").strip().lower()
            url = (row.get("layoffsfyi_url") or "").strip()
            if not slug:
                continue
            if url and not url.startswith("https://layoffs.fyi"):
                raise ValueError("layoffsfyi_url for %s must be a layoffs.fyi link, got %r" % (slug, url))
            out[slug] = {
                "industry": (row.get("industry") or "").strip() or None,
                "url": url or None,
                "note": (row.get("note") or "").strip() or None,
                "checked_on": (row.get("checked_on") or "").strip() or None,
            }
    return out


def apply_annotations(notices: Iterable[dict], annotations: Dict[str, dict]) -> None:
    for n in notices:
        ann = annotations.get(n["company_slug"])
        n["layoffsfyi"] = ann
        n["tech"] = bool(ann)
