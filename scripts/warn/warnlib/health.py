"""How long each source has been failing, and which failures should fail the workflow."""

from __future__ import annotations

import csv
import datetime as dt
import os
from typing import Dict, List, Optional, Tuple

from . import config
from .dates import to_date


def load_known_outages(path: str, today: dt.date) -> Tuple[Dict[str, str], List[str]]:
    """known_outages.csv (source,until,reason): {source: reason} for entries still in force, and
    problems. An entry needs a valid end date, so nothing can be silenced forever."""
    if not os.path.isfile(path):
        return {}, []
    known, problems = {}, []
    with open(path, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            source = (row.get("source") or "").strip()
            if not source:
                continue
            try:
                until = dt.date.fromisoformat((row.get("until") or "").strip())
            except ValueError:
                problems.append("%s: 'until' must be YYYY-MM-DD; entry ignored" % source)
                continue
            if until >= today:
                known[source] = "%s (until %s)" % ((row.get("reason") or "known outage").strip(), until)
    return known, problems


def track_failures(sources: Dict[str, dict], prev_sources: Dict[str, dict], prev_generated: Optional[str], today: dt.date) -> None:
    """Sets failing_since on every source that isn't giving complete, current data."""
    for key, meta in sources.items():
        if meta.get("status") == "skipped":
            continue
        if meta.get("status") == "ok" and not meta.get("suspicious"):
            # Files loaded by hand are only as current as the day they were downloaded.
            if (meta.get("last_success") or "") < today.isoformat():
                meta["failing_since"] = meta["last_success"]
            continue
        prev = prev_sources.get(key) or {}
        was_failing = prev and (prev.get("status") != "ok" or prev.get("suspicious"))
        since = prev.get("failing_since")
        if not since and was_failing:
            since = prev.get("last_success") or prev_generated
        meta["failing_since"] = since or today.isoformat()


def alerts(sources: Dict[str, dict], known: Dict[str, str], today: dt.date, days: int = config.SOURCE_ALERT_DAYS) -> List[str]:
    """One line per source failing for `days` or more that isn't a known outage."""
    out = []
    for key, meta in sources.items():
        since = to_date(meta.get("failing_since"))
        if not since or (today - since).days < days:
            continue
        if key in known:
            meta["known_outage"] = known[key]
            continue
        out.append(
            "%s has not worked for %d days (since %s; last success %s): %s"
            % (key, (today - since).days, since, meta.get("last_success") or "never", meta.get("reason") or meta.get("suspicious") or meta.get("live_error") or meta.get("status"))
        )
    return out
