"""warn-scraper (Big Local News, Apache-2.0): run it per state and map each state's CSV.

warn-scraper keeps each state's own columns, so every state has a preferred column
mapping plus generic synonyms. A file whose columns can't be mapped is reported and
skipped (the state then falls back to WARN Feed rows), never guessed at.

CLI (warn-scraper docs, usage page): `warn-scraper CA --data-dir DIR --cache-dir DIR`,
which writes DIR/ca.csv. New York's scraper reads the post-April-2025 Tableau dashboard
export, which its own code comment says returned 403 in 2026: check the run summary.
"""

from __future__ import annotations

import csv
import io
import os
import re
import shutil
import subprocess
from typing import Callable, Dict, List, Optional, Tuple

from . import config
from .dates import parse_date, parse_month
from .names import clean_text, display_place
from .records import ORIGIN_STATE, RawNotice, parse_employees


def norm_header(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (name or "").lower()).strip()


# Generic synonyms, tried after the state's own preferences. Order is priority.
SYNONYMS: Dict[str, List[str]] = {
    "company": [
        "company", "company name", "employer", "employer name", "business name", "job site name",
        "organization", "organization name", "name of company", "company or organization",
    ],
    "city": ["city", "city name", "location city", "site city"],
    "location": ["location", "layoff location", "site location", "address", "site address", "location address", "street address"],
    "county": ["county", "county name", "counties", "county parish"],
    "employees": [
        "num employees", "employees affected", "number of employees affected", "number affected", "workers affected",
        "workforce affected", "total layoff number", "number of workers", "of workers", "total employees affected",
        "affected employees", "no of employees", "number of employees", "employees", "total affected",
    ],
    "notice_date": [
        "notice date", "warn received date", "received date", "date received", "wfdd received date", "date reported",
        "notice received date", "date of notice", "warn date", "date posted", "received",
    ],
    "notice_month": ["month posted"],
    "effective_date": [
        "effective date", "layoff effective date", "effective layoff date", "layoff date", "layoff start date",
        "first layoff date", "date of layoff", "start date of layoff", "layoff begin date", "separation date", "closure date",
    ],
    "notice_type": [
        "layoff or closure", "closure layoff", "closure or layoff", "notice type", "type of layoff", "layoff type",
        "closure type", "event type", "type of event", "type",
    ],
}

# Each state's columns, from the scraper source (main branch, read 2026-11-28). Normalized names.
STATE_PREFERENCES: Dict[str, Dict[str, List[str]]] = {
    "CA": {
        "company": ["company"],
        "city": ["city"],
        "county": ["county"],
        "location": ["address"],
        "employees": ["num employees"],
        "notice_date": ["notice date", "received date"],
        "effective_date": ["effective date"],
        "notice_type": ["layoff or closure"],
    },
    "NJ": {
        "company": ["company"],
        "city": ["city"],
        "notice_month": ["month posted"],
        "effective_date": ["effective date"],
        "employees": ["workforce affected"],
    },
    "TX": {
        "company": ["job site name", "company name", "company"],
        "city": ["city name", "city"],
        "county": ["county name", "county"],
        "employees": ["total layoff number", "number of employees", "employees"],
        "notice_date": ["notice date", "wfdd received date", "received date"],
        "effective_date": ["layoff date", "effective date"],
    },
}


def map_columns(state: str, header: List[str]) -> Dict[str, str]:
    """{field: original column name} for the columns this file has."""
    by_norm = {}
    for col in header:
        by_norm.setdefault(norm_header(col), col)
    mapping: Dict[str, str] = {}
    used = set()
    prefs = STATE_PREFERENCES.get(state, {})
    for fld in SYNONYMS:
        for candidate in prefs.get(fld, []) + SYNONYMS[fld]:
            col = by_norm.get(candidate)
            if col and col not in used:
                mapping[fld] = col
                used.add(col)
                break
    return mapping


def parse_scraper_csv(state: str, path: str) -> Tuple[List[RawNotice], dict]:
    """Rows from one state's warn-scraper CSV. info has the header, mapping and any problem."""
    with open(path, newline="", encoding="utf-8-sig", errors="replace") as f:
        text = f.read()
    reader = csv.DictReader(io.StringIO(text))
    header = reader.fieldnames or []
    mapping = map_columns(state, header)
    info = {"header": header, "mapping": mapping}
    has_date = any(k in mapping for k in ("notice_date", "notice_month", "effective_date"))
    if "company" not in mapping or not has_date:
        info["problem"] = "unrecognized columns (need a company and a date column)"
        return [], info

    rows: List[RawNotice] = []
    skipped = 0
    for rec in reader:
        get = lambda fld: rec.get(mapping[fld]) if fld in mapping else None  # noqa: E731
        company = clean_text(get("company"))
        if not company:
            skipped += 1
            continue
        notice, precision = parse_date(get("notice_date")) if "notice_date" in mapping else (None, None)
        if not notice and "notice_month" in mapping:
            notice, precision = parse_month(get("notice_month"))
            if not notice:
                notice, precision = parse_date(get("notice_month"))
        effective, _ = parse_date(get("effective_date"))
        if not notice and not effective:
            skipped += 1
            continue
        city = display_place(get("city"))
        location = clean_text(get("location"))
        rows.append(
            RawNotice(
                state=state,
                company_as_filed=company,
                origin=ORIGIN_STATE,
                location_as_filed=clean_text(get("city")) or location,
                city=city,
                county=display_place(get("county")),
                employees=parse_employees(get("employees")),
                notice_date=notice,
                notice_precision=precision,
                effective_date=effective,
                notice_type=clean_text(get("notice_type")),
            )
        )
    info["rows"] = len(rows)
    info["skipped_rows"] = skipped
    return rows, info


def find_output(data_dir: str, state: str) -> Optional[str]:
    for candidate in (
        os.path.join(data_dir, "%s.csv" % state.lower()),
        os.path.join(data_dir, "%s.csv" % state.upper()),
        os.path.join(data_dir, "exports", "%s.csv" % state.lower()),
    ):
        if os.path.isfile(candidate) and os.path.getsize(candidate) > 0:
            return candidate
    return None


Runner = Callable[..., "subprocess.CompletedProcess"]


def run_scraper(states, data_dir: str, cache_dir: str, timeout: int = config.SCRAPER_TIMEOUT_SECONDS, runner: Runner = subprocess.run, which=shutil.which) -> Dict[str, dict]:
    """Runs warn-scraper once per state so one broken state can't sink the others."""
    exe = which(config.SCRAPER_COMMAND)
    if not exe:
        return {st: {"status": "not-installed", "reason": "%s is not on PATH" % config.SCRAPER_COMMAND} for st in states}
    os.makedirs(data_dir, exist_ok=True)
    os.makedirs(cache_dir, exist_ok=True)
    results: Dict[str, dict] = {}
    for st in states:
        try:
            proc = runner([exe, st, "--data-dir", data_dir, "--cache-dir", cache_dir], capture_output=True, text=True, timeout=timeout)
        except subprocess.TimeoutExpired:
            results[st] = {"status": "failed", "reason": "timed out after %ss" % timeout}
            continue
        path = find_output(data_dir, st)
        if proc.returncode != 0:
            tail = (proc.stderr or proc.stdout or "").strip().splitlines()[-1:] or [""]
            results[st] = {"status": "failed", "reason": "exit %s: %s" % (proc.returncode, tail[0][:300])}
        elif not path:
            results[st] = {"status": "failed", "reason": "no output file in %s" % data_dir}
        else:
            results[st] = {"status": "ok", "path": path}
    return results


def collect_existing(states, data_dir: str) -> Dict[str, dict]:
    """Uses CSVs already in data_dir (from an earlier warn-scraper run or a test fixture)."""
    results = {}
    for st in states:
        path = find_output(data_dir, st)
        results[st] = {"status": "ok", "path": path} if path else {"status": "missing", "reason": "no %s.csv in %s" % (st.lower(), data_dir)}
    return results
