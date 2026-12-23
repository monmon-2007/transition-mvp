"""California and Texas, read straight from the state agency's own files.

warn-scraper isn't used for these two because:
  - California: it drops the address column of EDD's PDF reports, so three sites on one notice
    look like the same filing repeated, and it downloads twelve years of PDFs, any one of which
    can fail the run. Only the current spreadsheet and the fiscal years inside WINDOW_DAYS are
    needed.
  - Texas: a refused request surfaces only as "Scraper isn't scraping."

Requests carry the pipeline's own user agent. A refusal is reported with its URL and status and
is never worked around: no proxies, browser impersonation or challenge solving. When a state
refuses this machine, someone can download the files in a browser and put them in
scripts/warn/manual/{ST}/{YYYY-MM-DD}/ (see the README).

Needs openpyxl and pdfplumber, which warn-scraper installs; they're imported on use.
"""

from __future__ import annotations

import csv
import datetime as dt
import html
import os
import re
import time
import urllib.parse
from typing import Callable, Dict, List, Optional, Sequence, Tuple

from . import config
from .dates import parse_date
from .http import HttpError, http_get

Get = Callable[[str], Tuple[int, bytes]]
Parsed = Tuple[List[dict], List[str]]  # (rows, output columns)

_HREF = re.compile(r"""href\s*=\s*["']([^"']+)["']""", re.I)
_CHALLENGE = re.compile(rb"just a moment|challenge-platform|cf-chl|captcha|access denied|request unsuccessful", re.I)

CA_COLUMNS = ["notice_date", "effective_date", "received_date", "company", "city", "num_employees", "layoff_or_closure", "county", "address", "source_file"]
TX_COLUMNS = ["NOTICE_DATE", "JOB_SITE_NAME", "COUNTY_NAME", "WDA_NAME", "TOTAL_LAYOFF_NUMBER", "LayOff_Date", "WFDD_RECEIVED_DATE", "CITY_NAME"]
# EDD's headers, normalized. The wording and line breaks vary by year and file.
CA_HEADERS = {
    "county": "county",
    "county parish": "county",
    "notice date": "notice_date",
    "received date": "received_date",
    "processed date": "received_date",
    "effective date": "effective_date",
    "company": "company",
    "layoff closure": "layoff_or_closure",
    "layoff closure type": "layoff_or_closure",
    "no of employees": "num_employees",
    "address": "address",
}
CA_REQUIRED = {"notice_date", "effective_date", "company", "num_employees", "county", "address"}


class SourceError(Exception):
    """A state's page or file couldn't be fetched or read. The message is shown in the run summary."""


def _norm(value: object) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()


def _cell(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, dt.datetime):
        return value.date().isoformat()
    return re.sub(r"\s+", " ", str(value)).strip()


# ── Fetching ───────────────────────────────────────────────────────────────────


def fetch(url: str, get: Get = http_get, sleep: Callable[[float], None] = time.sleep) -> bytes:
    """One polite GET. A server error or dropped connection is retried once; a refusal never is."""
    for attempt in (0, 1):
        try:
            status, body = get(url)
        except (HttpError, OSError) as e:
            status, body = 0, str(e).encode("utf-8", "replace")
        if status == 200:
            return body
        if attempt == 0 and (status == 0 or status >= 500) and not _CHALLENGE.search(body[:20000]):
            sleep(5)
            continue
        break
    if status in (401, 403, 429) or _CHALLENGE.search(body[:20000]):
        raise SourceError("%s refused this machine (HTTP %s, bot protection or rate limit)" % (url, status))
    raise SourceError("%s returned %s" % (url, "HTTP %s" % status if status else "no response: %s" % body.decode("utf-8", "replace")[:150]))


def find_links(page: bytes, base: str, pattern: str) -> List[str]:
    """Absolute, unique links on the page whose path matches, limited to the page's own host."""
    host = urllib.parse.urlparse(base).hostname
    out: List[str] = []
    for href in _HREF.findall(page.decode("utf-8", "replace")):
        url = urllib.parse.urljoin(base, html.unescape(href.strip()))
        parts = urllib.parse.urlparse(url)
        if parts.scheme == "https" and parts.hostname == host and re.search(pattern, parts.path, re.I) and url not in out:
            out.append(url)
    return out


def ca_fiscal_year_end(name: str) -> Optional[int]:
    """'warn-report-for-7-1-25-to-6-30-26.pdf' -> 2026; no recognizable date -> None."""
    m = re.search(r"to-?0?6-30-(\d{4}|\d{2})\D*$", name, re.I)
    if not m:
        return None
    year = int(m.group(1))
    return year + 2000 if year < 100 else year


def wanted_ca(url: str, today: dt.date) -> bool:
    """The current spreadsheet, plus reports whose fiscal year reaches into the data window."""
    end = ca_fiscal_year_end(os.path.basename(urllib.parse.urlparse(url).path))
    return end is None or dt.date(end, 6, 30) >= today - dt.timedelta(days=config.WINDOW_DAYS)


def wanted_tx(url: str, today: dt.date) -> bool:
    m = re.search(r"-(\d{4})\D*$", os.path.basename(urllib.parse.urlparse(url).path))
    return m is None or int(m.group(1)) >= (today - dt.timedelta(days=config.WINDOW_DAYS)).year


# ── Parsing ────────────────────────────────────────────────────────────────────


def ca_rows_from_table(table: Sequence[Sequence[object]], columns: Optional[List[Optional[str]]]) -> Tuple[List[dict], Optional[List[Optional[str]]]]:
    """Rows of one table. `columns` is the header found earlier in the file (only page one has it).
    Tables of another width are EDD's monthly summary, not notices."""
    out: List[dict] = []
    for raw in table:
        names = [CA_HEADERS.get(_norm(c)) for c in raw]
        if CA_REQUIRED <= set(names):
            columns = names
            continue
        if columns is None or len(raw) != len(columns):
            continue
        row = {name: _cell(value) for name, value in zip(columns, raw) if name}
        if row.get("company") and parse_date(row.get("notice_date"))[0]:
            out.append(row)
    return out, columns


def _finish_ca(rows: List[dict], columns: Optional[list], path: str) -> List[dict]:
    if columns is None:
        raise SourceError("%s: no table with the expected columns" % os.path.basename(path))
    for row in rows:
        row["source_file"] = os.path.basename(path)
    return rows


def _load_workbook(path: str):
    from openpyxl import load_workbook

    return load_workbook(path, read_only=False, data_only=True)


def parse_ca_xlsx(path: str) -> List[dict]:
    book = _load_workbook(path)
    # The real sheet name has a trailing space; other sheets repeat a subset of these rows.
    sheet = next((s for s in book.worksheets if _norm(s.title) == "detailed warn report"), None)
    if sheet is None:
        raise SourceError("%s: no 'Detailed WARN Report' sheet (has %s)" % (os.path.basename(path), book.sheetnames))
    rows, columns = ca_rows_from_table(list(sheet.iter_rows(values_only=True)), None)
    return _finish_ca(rows, columns, path)


def parse_ca_pdf(path: str) -> List[dict]:
    import pdfplumber

    rows: List[dict] = []
    columns = None
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            for table in page.extract_tables():
                found, columns = ca_rows_from_table(table, columns)
                rows.extend(found)
    return _finish_ca(rows, columns, path)


def parse_tx_xlsx(path: str) -> List[dict]:
    """Reads by header name, so a reordered or extra column can't shift the data."""
    table = list(_load_workbook(path).worksheets[0].iter_rows(values_only=True))
    index = {_norm(c): i for i, c in reversed(list(enumerate(table[0] if table else ()))) if _norm(c)}
    missing = [c for c in TX_COLUMNS if _norm(c) not in index and c != "WDA_NAME"]
    if missing:
        raise SourceError("%s: missing columns %s" % (os.path.basename(path), missing))
    rows = [{c: _cell(raw[index[_norm(c)]]) for c in TX_COLUMNS if _norm(c) in index} for raw in table[1:]]
    return [r for r in rows if r["JOB_SITE_NAME"]]


def parse_files(state: str, paths: Sequence[str]) -> Parsed:
    rows: List[dict] = []
    for path in paths:
        try:
            if state == "TX":
                found = parse_tx_xlsx(path)
            else:
                found = parse_ca_pdf(path) if path.lower().endswith(".pdf") else parse_ca_xlsx(path)
        except SourceError:
            raise
        except Exception as e:  # a web page saved as .xlsx, a damaged PDF, a missing parser
            raise SourceError("%s could not be read: %s: %s" % (os.path.basename(path), type(e).__name__, str(e)[:150]))
        if not found:
            # Every wanted file has rows; an empty one would look like withdrawn notices.
            raise SourceError("%s has no notices in it" % os.path.basename(path))
        rows.extend(found)
    if not rows:
        raise SourceError("no files to read")
    return rows, (TX_COLUMNS if state == "TX" else CA_COLUMNS)


def covers_from(state: str, paths: Sequence[str], today: dt.date) -> str:
    """The first day these files cover: a fiscal year starts on 1 July (CA), a calendar year on 1 January (TX)."""
    names = [os.path.basename(p) for p in paths]
    if state == "TX":
        years = [int(m.group(1)) for m in (re.search(r"-(\d{4})\D*$", n) for n in names) if m]
        return "%d-01-01" % min(years or [today.year])
    # The undated spreadsheet is the current fiscal year.
    ends = [ca_fiscal_year_end(n) or today.year + (1 if today.month >= 7 else 0) for n in names]
    return "%d-07-01" % (min(ends) - 1)


# ── One state ──────────────────────────────────────────────────────────────────

SOURCES = {
    "CA": {"page": config.STATES["CA"]["warn_url"], "links": r"warn[-_]?report[^/]*\.(?:pdf|xlsx)$", "wanted": wanted_ca},
    "TX": {"page": config.STATES["TX"]["warn_url"], "links": r"/warn-act-listings-[^/]*\.xlsx$", "wanted": wanted_tx},
}


def download(state: str, folder: str, today: dt.date, get: Get = http_get, sleep: Callable[[float], None] = time.sleep) -> List[str]:
    src = SOURCES[state]
    page = fetch(src["page"], get, sleep)
    links = find_links(page, src["page"], src["links"])
    if not links:
        why = "it is a bot-protection page" if _CHALLENGE.search(page[:20000]) else "the page layout may have changed"
        raise SourceError("%s has no WARN file links; %s" % (src["page"], why))
    os.makedirs(folder, exist_ok=True)
    paths = []
    for url in links:
        if not src["wanted"](url, today):
            continue
        sleep(1)
        path = os.path.join(folder, os.path.basename(urllib.parse.urlparse(url).path))
        body = fetch(url, get, sleep)
        with open(path, "wb") as f:
            f.write(body)
        paths.append(path)
    return paths


def newest_manual(manual_dir: Optional[str], state: str, today: dt.date) -> Tuple[Optional[dt.date], List[str]]:
    """The latest {manual_dir}/{ST}/{YYYY-MM-DD}/ folder that isn't in the future, and its files."""
    root = os.path.join(manual_dir or "", state)
    best: Tuple[Optional[dt.date], List[str]] = (None, [])
    for name in sorted(os.listdir(root)) if manual_dir and os.path.isdir(root) else []:
        try:
            day = dt.date.fromisoformat(name)
        except ValueError:
            continue
        files = [os.path.join(root, name, f) for f in sorted(os.listdir(os.path.join(root, name))) if f.lower().endswith((".xlsx", ".pdf"))]
        if files and day <= today:
            best = (day, files)
    return best


def _write_csv(state: str, parsed: Parsed, out_dir: str) -> str:
    rows, columns = parsed
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "%s.csv" % state.lower())
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=columns, extrasaction="ignore", restval="")
        writer.writeheader()
        writer.writerows(rows)
    return path


def run_direct(
    states: Sequence[str],
    out_dir: str,
    cache_dir: str,
    today: dt.date,
    last_success: Optional[Dict[str, Optional[str]]] = None,
    manual_dir: Optional[str] = None,
    get: Get = http_get,
    sleep: Callable[[float], None] = time.sleep,
) -> Dict[str, dict]:
    """Same result shape as run_scraper. Files downloaded by hand are used only when the live
    source fails and they're newer than the last successful read; `as_of` is then their date."""
    results: Dict[str, dict] = {}
    for st in states:
        try:
            paths = download(st, os.path.join(cache_dir, st.lower()), today, get, sleep)
            parsed = parse_files(st, paths)
            results[st] = {"status": "ok", "via": "state website", "covers_from": covers_from(st, paths, today), "path": _write_csv(st, parsed, out_dir)}
            continue
        except SourceError as e:
            reason = str(e)
        day, files = newest_manual(manual_dir, st, today)
        if day and day.isoformat() > ((last_success or {}).get(st) or ""):
            try:
                path = _write_csv(st, parse_files(st, files), out_dir)
                results[st] = {"status": "ok", "via": "files downloaded by hand", "as_of": day.isoformat(), "covers_from": covers_from(st, files, day), "live_error": reason, "path": path}
                continue
            except SourceError as e:
                reason += "; manual files from %s: %s" % (day, e)
        results[st] = {"status": "failed", "reason": reason}
    return results
