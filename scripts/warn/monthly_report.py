#!/usr/bin/env python3
"""Counts for the monthly data post (report edge 28): WARN notices filed in a month, by state.

    python scripts/warn/monthly_report.py --month 2026-11 > november.md

Counts come straight from src/data/warn/notices.json (notice date in the month, one row
per folded notice). The deadline lines are federal rules counted from each notice's
effective date, the same arithmetic the notice pages show; check them before publishing.
"""

from __future__ import annotations

import argparse
import calendar
import datetime as dt
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from warnlib import config  # noqa: E402

SITE = "https://www.novapivots.com"


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--month", required=True, help="YYYY-MM")
    p.add_argument("--data-dir", default="src/data/warn")
    args = p.parse_args(argv)
    year, month = (int(x) for x in args.month.split("-"))
    label = "%s %d" % (calendar.month_name[month], year)

    with open(os.path.join(args.data_dir, "notices.json"), encoding="utf-8") as f:
        data = json.load(f)
    if data["meta"].get("fixture"):
        print("This is fixture data (made-up companies). Run the pipeline before writing a post.", file=sys.stderr)
        return 1
    notices = [n for n in data["notices"] if (n.get("notice_date") or "").startswith(args.month) and n.get("status") != "no-longer-listed"]

    print("# WARN notices filed in %s: by state, with the deadlines they trigger\n" % label)
    print("| State | Notices | Employees listed | Closures |")
    print("|---|---:|---:|---:|")
    total_n = total_e = 0
    for code in config.STATE_CODES:
        rows = [n for n in notices if n["state"] == code]
        employees = sum(n.get("employees_affected") or 0 for n in rows)
        closures = sum(1 for n in rows if n.get("closure"))
        total_n += len(rows)
        total_e += employees
        print("| [%s](%s/warn/%s) | %d | %s | %d |" % (config.STATES[code]["name"], SITE, config.STATES[code]["slug"], len(rows), "{:,}".format(employees), closures))
    print("| **Total** | **%d** | **%s** | |\n" % (total_n, "{:,}".format(total_e)))

    effective = sorted(n["effective_date"] for n in notices if n.get("effective_date"))
    if effective:
        first, last = dt.date.fromisoformat(effective[0]), dt.date.fromisoformat(effective[-1])
        print("Effective dates in these notices run from %s to %s. For someone whose job ends on a notice's effective date and whose coverage ends that day:\n" % (first.strftime("%B %-d, %Y"), last.strftime("%B %-d, %Y")))
        print("- COBRA election: at least 60 days, counted from the later of losing coverage or receiving the election notice (29 U.S.C. 1165).")
        print("- Marketplace special enrollment: 60 days after coverage ends (45 CFR 155.420).")
        print("- Workers 40 and older in a group program: at least 45 days to consider a release of age claims, then 7 days to revoke (29 U.S.C. 626(f)).")
        print("- H-1B, L-1, O-1, TN and similar workers: up to 60 days under the current rule, a rule DHS has proposed to end (8 CFR 214.1(l)(2); FR 2026-18631).\n")
    print("Source: WARN notices published by each state agency, collected daily by NovaPivots, and %s. Notices can be amended or withdrawn." % config.FEED_CREDIT)
    print("Each company's notice page, with its dates and sources: %s/layoffs" % SITE)
    return 0


if __name__ == "__main__":
    sys.exit(main())
