"""Date parsing for state WARN files, which use every format there is."""

from __future__ import annotations

import calendar
import datetime as dt
import re
from typing import Optional, Tuple

MONTHS = {
    name: i
    for i, names in enumerate(
        [
            (),
            ("jan", "january"),
            ("feb", "february"),
            ("mar", "march"),
            ("apr", "april"),
            ("may",),
            ("jun", "june"),
            ("jul", "july"),
            ("aug", "august"),
            ("sep", "sept", "september"),
            ("oct", "october"),
            ("nov", "november"),
            ("dec", "december"),
        ]
    )
    for name in names
}

# Excel stores dates as days since 1899-12-30 (accounting for its 1900 leap-year bug).
EXCEL_EPOCH = dt.date(1899, 12, 30)

ParsedDate = Tuple[Optional[str], Optional[str]]  # (ISO date, "day" | "month")


def _valid(y: int, m: int, d: int) -> Optional[dt.date]:
    try:
        date = dt.date(y, m, d)
    except ValueError:
        return None
    return date if 1980 <= date.year <= 2100 else None


def _year(text: str) -> int:
    y = int(text)
    return 2000 + y if y < 100 else y


_ISO = re.compile(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})")
_US = re.compile(r"(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)")
_MONTH_DAY_YEAR = re.compile(r"([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})")
_DAY_MONTH_YEAR = re.compile(r"(\d{1,2})(?:st|nd|rd|th)?[\s-]+([A-Za-z]{3,9})\.?,?[\s-]+(\d{4}|\d{2})(?!\d)")
_MONTH_YEAR = re.compile(r"^([A-Za-z]{3,9})\.?[\s,/-]+(\d{4}|\d{2})$")
_NUM_MONTH_YEAR = re.compile(r"^(\d{1,2})[/-](\d{4})$")
_YEAR_MONTH = re.compile(r"^(\d{4})-(\d{1,2})$")
_EXCEL_SERIAL = re.compile(r"^(\d{5})(?:\.0+)?$")


def parse_date(value: object) -> ParsedDate:
    """Returns (ISO date, precision) or (None, None).

    Handles 2026-11-02, 2026-11-02 00:00:00, 11/02/2026, 11/2/26, November 2, 2026,
    2 Nov 2026, Excel serial numbers, month-only values ("November 2026", "Nov-26",
    "11/2026", "2026-11" -> the 1st, precision "month"), and the first date inside text
    such as "03/01/2027 - 03/15/2027" or "Beginning 3/1/2027".
    """
    if value is None:
        return None, None
    if isinstance(value, dt.datetime):
        return value.date().isoformat(), "day"
    if isinstance(value, dt.date):
        return value.isoformat(), "day"
    text = str(value).strip()
    if not text or text.lower() in {"n/a", "na", "none", "null", "tbd", "unknown", "-", "nan"}:
        return None, None

    m = _EXCEL_SERIAL.match(text)
    if m:
        serial = int(m.group(1))
        if 29000 <= serial <= 73000:  # 1979..2099
            return (EXCEL_EPOCH + dt.timedelta(days=serial)).isoformat(), "day"
        return None, None

    for pattern, order in ((_ISO, "ymd"), (_US, "mdy")):
        for m in pattern.finditer(text):
            a, b, c = m.groups()
            date = _valid(int(a), int(b), int(c)) if order == "ymd" else _valid(_year(c), int(a), int(b))
            if date:
                return date.isoformat(), "day"

    m = _MONTH_DAY_YEAR.search(text)
    if m and m.group(1).lower() in MONTHS:
        date = _valid(int(m.group(3)), MONTHS[m.group(1).lower()], int(m.group(2)))
        if date:
            return date.isoformat(), "day"

    m = _DAY_MONTH_YEAR.search(text)
    if m and m.group(2).lower() in MONTHS:
        date = _valid(_year(m.group(3)), MONTHS[m.group(2).lower()], int(m.group(1)))
        if date:
            return date.isoformat(), "day"

    return parse_month(text)


def parse_month(value: object) -> ParsedDate:
    """Month-only values: "November 2026", "Nov-26", "11/2026", "2026-11" -> ("2026-11-01", "month")."""
    if value is None:
        return None, None
    text = str(value).strip()
    m = _MONTH_YEAR.match(text)
    if m and m.group(1).lower() in MONTHS:
        date = _valid(_year(m.group(2)), MONTHS[m.group(1).lower()], 1)
        return (date.isoformat(), "month") if date else (None, None)
    m = _NUM_MONTH_YEAR.match(text)
    if m:
        date = _valid(int(m.group(2)), int(m.group(1)), 1)
        return (date.isoformat(), "month") if date else (None, None)
    m = _YEAR_MONTH.match(text)
    if m:
        date = _valid(int(m.group(1)), int(m.group(2)), 1)
        return (date.isoformat(), "month") if date else (None, None)
    return None, None


def to_date(iso: Optional[str]) -> Optional[dt.date]:
    return dt.date.fromisoformat(iso) if iso else None


def add_months(date: dt.date, months: int) -> dt.date:
    """Calendar months, clamped to the last day of the target month (31 Jan + 1 month = 28/29 Feb)."""
    index = date.year * 12 + (date.month - 1) + months
    year, month = divmod(index, 12)
    month += 1
    day = min(date.day, calendar.monthrange(year, month)[1])
    return dt.date(year, month, day)


def parse_timestamp_date(value: Optional[str]) -> Optional[dt.date]:
    """'2026-09-24T04:57:03Z' -> date(2026, 9, 24)."""
    if not value:
        return None
    m = _ISO.match(value.strip())
    if not m:
        return None
    return _valid(int(m.group(1)), int(m.group(2)), int(m.group(3)))
