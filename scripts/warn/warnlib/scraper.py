"""warn-scraper (Big Local News, Apache-2.0): run it per state and map each state's CSV.

warn-scraper keeps each state's own columns, so every state has a preferred column
mapping plus generic synonyms. A file whose columns can't be mapped is reported and
skipped (the state then falls back to WARN Feed rows), never guessed at.

CLI (warn-scraper docs, usage page): `warn-scraper CA --data-dir DIR --cache-dir DIR`,
which writes DIR/ca.csv. New York's scraper reads the post-April-2025 Tableau dashboard
export. California and Texas are read by warnlib/direct.py, which writes the same CSV layout.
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
    # State-specific only (below): the site's street address, and when the state logged the notice.
    "site_address": [],
    "received_date": [],
    "dba": ["doing business as name"],
    "employees_fallback": [],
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
        "site_address": ["address"],
        "employees": ["num employees"],
        "notice_date": ["notice date", "received date"],
        "received_date": ["received date"],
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
    # Headers as published on 2026-12-22 (normalizing drops the trailing spaces).
    "NY": {
        "company": ["business legal name"],
        "county": ["impacted site county"],
        "site_address": ["impacted site address"],
        "employees": ["number of affected workers"],
        "notice_date": ["date of warn notice"],
        "effective_date": ["date layoff closure starts"],
        "notice_type": ["layoff or closure"],
    },
    # Illinois publishes no layoff date. "Impact Date" is filled only for federal Trade petitions,
    # where it is a year before the petition, so it must never be read as the effective date.
    # "Approximate Total # of Full-Time Employees" is the site's headcount, not the number laid off.
    # "Revised Layoff" is the current number; it is 0 on rows that were never revised.
    "IL": {
        "company": ["location name"],
        "city": ["location city"],
        "county": ["county"],
        "site_address": ["location address"],
        "employees": ["revised layoff"],
        "employees_fallback": ["expected layoff"],
        "notice_date": ["initial date reported"],
        "notice_type": ["reason"],
    },
}
_RESCISSION_SUFFIX = re.compile(r"\s*\(\s*resc(?:ission|inded)\s*\)\s*$", re.I)


def unique_header(header: List[str]) -> List[str]:
    """Repeated names get a suffix so csv can't silently drop a column: ['N ', 'N '] -> ['N ', 'N #2']."""
    seen: Dict[str, int] = {}
    out = []
    for name in header:
        key = norm_header(name)
        seen[key] = seen.get(key, 0) + 1
        out.append(name if seen[key] == 1 or not key else "%s #%d" % (name.strip(), seen[key]))
    return out


def map_columns(state: str, header: List[str]) -> Dict[str, str]:
    """{field: original column name} for the columns this file has."""
    by_norm = {}
    for col in header:
        by_norm.setdefault(norm_header(col), col)
    mapping: Dict[str, str] = {}
    used = set()
    # The state's own choices first, for every field, so that a generic synonym can't take their column.
    for choices in (STATE_PREFERENCES.get(state, {}), SYNONYMS):
        for fld in SYNONYMS:
            for candidate in choices.get(fld, []) if fld not in mapping else []:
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
    lines = csv.reader(io.StringIO(text))
    header = next(lines, [])
    unique = unique_header(header)
    mapping = map_columns(state, unique)
    info = {"header": header, "mapping": mapping}
    has_date = any(k in mapping for k in ("notice_date", "notice_month", "effective_date"))
    if "company" not in mapping or not has_date:
        info["problem"] = "unrecognized columns (need a company and a date column)"
        return [], info

    # New York repeats its count column. The copies agree today; where they ever differ, neither is trusted.
    count_col = mapping.get("employees")
    copies = [c for c in unique if count_col and c != count_col and re.match(re.escape(norm_header(count_col)) + r" \d+$", norm_header(c))]

    rows: List[RawNotice] = []
    skipped = conflicts = 0
    for values in lines:
        rec = dict(zip(unique, values))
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
        employees = parse_employees(get("employees"))
        if any(parse_employees(rec.get(c)) != employees for c in copies):
            employees = None
            conflicts += 1
        if not employees and "employees_fallback" in mapping:
            employees = parse_employees(get("employees_fallback"))
        notice_type = clean_text(get("notice_type"))
        if _RESCISSION_SUFFIX.search(company):
            company = _RESCISSION_SUFFIX.sub("", company)
            notice_type = "%s (rescinded)" % (notice_type or "Notice")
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
                employees=employees,
                notice_date=notice,
                notice_precision=precision,
                effective_date=effective,
                notice_type=notice_type,
                dba=clean_text(get("dba")),
                site_address=clean_text(get("site_address")),
                received_date=parse_date(get("received_date"))[0],
            )
        )
    info["rows"] = len(rows)
    info["skipped_rows"] = skipped
    if conflicts:
        info["conflicting_counts"] = conflicts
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
