#!/usr/bin/env python3
"""Search Console checks for the WARN pages (report edge 19 indexing gates).

    python scripts/warn/search_console.py --pages pages.csv [--write]

`pages.csv` is Search Console's Performance > Pages export (columns "Top pages",
"Clicks", "Impressions", ...) covering at least the last 90 days. It reports:
  - notice pages indexed for 90+ days with no impressions -> noindex candidates;
    --write appends them to index_overrides.csv, which the next pipeline run applies;
  - the share of notice pages indexed 60+ days that earned any impression. If it's at
    least 30%, the budget may grow 25% (pass --index-budget to the pipeline).
These thresholds are the report's proposals; tune them as data comes in.
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--pages", required=True, help="Search Console Pages export (CSV)")
    p.add_argument("--data-dir", default="src/data/warn")
    p.add_argument("--overrides", default=os.path.join(HERE, "index_overrides.csv"))
    p.add_argument("--today", help="YYYY-MM-DD")
    p.add_argument("--write", action="store_true")
    args = p.parse_args(argv)
    today = dt.date.fromisoformat(args.today) if args.today else dt.date.today()

    impressions = {}
    with open(args.pages, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            url = row.get("Top pages") or row.get("Page") or ""
            path = urllib.parse.urlparse(url).path.rstrip("/")
            try:
                impressions[path] = int(str(row.get("Impressions") or "0").replace(",", ""))
            except ValueError:
                continue

    with open(os.path.join(args.data_dir, "notices.json"), encoding="utf-8") as f:
        notices = [n for n in json.load(f)["notices"] if n.get("indexable") and n.get("indexed_since")]

    def path(n):
        return "/layoffs/%s/%s" % (n["company_slug"], n["url_key"])

    def age(n):
        return (today - dt.date.fromisoformat(n["indexed_since"])).days

    stale = [n for n in notices if age(n) >= 90 and impressions.get(path(n), 0) == 0]
    mature = [n for n in notices if age(n) >= 60]
    earning = [n for n in mature if impressions.get(path(n), 0) > 0]
    share = (len(earning) / len(mature)) if mature else 0.0

    print("Indexed notice pages: %d; indexed 60+ days: %d; of those with impressions: %d (%.0f%%)." % (len(notices), len(mature), len(earning), share * 100))
    print("Expansion check (30%% within 60 days): %s." % ("met, the budget may grow 25%" if mature and share >= 0.30 else "not met, keep the budget"))
    print("Noindex candidates (90+ days, no impressions): %d" % len(stale))
    for n in stale:
        print("  %s (indexed since %s)" % (path(n), n["indexed_since"]))

    if args.write and stale:
        existing = set()
        if os.path.isfile(args.overrides):
            with open(args.overrides, newline="", encoding="utf-8") as f:
                existing = {r.get("url_path") for r in csv.DictReader(f)}
        with open(args.overrides, "a", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            for n in stale:
                if path(n) not in existing:
                    w.writerow([path(n), "noindex", "no impressions after 90 days", today.isoformat()])
        print("Appended to %s; the next pipeline run applies them." % args.overrides)
    return 0


if __name__ == "__main__":
    sys.exit(main())
