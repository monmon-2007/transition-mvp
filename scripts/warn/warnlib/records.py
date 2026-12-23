"""The raw record every source is mapped into before normalizing and folding."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Optional

ORIGIN_STATE = "state-direct"
ORIGIN_FEED = "warn-feed"

_CLOSURE = re.compile(r"\bclos(?:ure|ing|ed|e)s?\b", re.I)
_NOT_CLOSURE = re.compile(r"\bno(?:t)?\s+(?:a\s+)?clos", re.I)
_RESCINDED = re.compile(r"\bresc(?:ind|ission)", re.I)
_INT = re.compile(r"\d[\d,]*")


@dataclass
class RawNotice:
    state: str
    company_as_filed: str
    origin: str
    dba: Optional[str] = None
    location_as_filed: Optional[str] = None
    city: Optional[str] = None
    county: Optional[str] = None
    employees: Optional[int] = None
    notice_date: Optional[str] = None
    notice_precision: Optional[str] = None
    effective_date: Optional[str] = None
    notice_type: Optional[str] = None
    source_id: Optional[str] = None
    # Street address of the affected site. Kept apart from location_as_filed, which is part of
    # the notice's identity, so learning an address never changes a notice's id or URL.
    site_address: Optional[str] = None
    received_date: Optional[str] = None
    extra: dict = field(default_factory=dict)

    @property
    def closure(self) -> bool:
        return is_closure(self.notice_type)

    @property
    def anchor_date(self) -> Optional[str]:
        """The date that orders filings: the notice date, else the effective date."""
        return self.notice_date or self.effective_date


def is_rescinded(notice_type: Optional[str]) -> bool:
    return bool(_RESCINDED.search(notice_type or ""))


def is_closure(notice_type: Optional[str]) -> bool:
    if not notice_type or is_rescinded(notice_type):
        return False
    return bool(_CLOSURE.search(notice_type)) and not _NOT_CLOSURE.search(notice_type)


def parse_employees(value: object) -> Optional[int]:
    """'120', '120.0', '1,200', 'Approximately 75', '75 (phase 1)' -> int; 'TBD', '' -> None."""
    if value is None:
        return None
    if isinstance(value, (int, float)):
        n = int(value)
        return n if n >= 0 else None
    m = _INT.search(str(value))
    if not m:
        return None
    try:
        n = int(m.group(0).replace(",", ""))
    except ValueError:
        return None
    return n if 0 <= n < 1_000_000 else None
