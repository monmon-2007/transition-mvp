#!/usr/bin/env python3
"""Daily WARN refresh: WARN Feed (CC BY 4.0) + warn-scraper (Apache-2.0) -> src/data/warn.

    python scripts/warn/pipeline.py --data-dir src/data/warn

Exit codes: 0 data written; 3 data written but a source needs attention (the WARN Feed
license check failed); 4 data written but a source has failed for days (see warnlib/health.py);
1 nothing written (no usable source and no earlier data).
See scripts/warn/README.md for setup, inputs and what each output field means.
"""

from __future__ import annotations

import argparse
import datetime as dt
import os
import sys
from typing import Dict, List

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from warnlib import config  # noqa: E402
from warnlib.direct import run_direct  # noqa: E402
from warnlib.feed import FeedResult, fetch_feed, parse_feed_csv  # noqa: E402
from warnlib.fold import build_notice, dedupe, fold, in_window, prefer_state_direct  # noqa: E402
from warnlib.gates import apply_annotations, apply_gates, load_annotations, load_overrides  # noqa: E402
from warnlib.health import alerts, load_known_outages, track_failures  # noqa: E402
from warnlib.merge import merge, source_key  # noqa: E402
from warnlib.records import ORIGIN_STATE  # noqa: E402
from warnlib.output import build_companies, load_previous, trim_changes, write_all, SCHEMA_VERSION  # noqa: E402
from warnlib.scraper import collect_existing, parse_scraper_csv, run_scraper  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))


def parse_args(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data-dir", default="src/data/warn", help="where notices.json etc. live (read, then rewritten)")
    p.add_argument("--work-dir", default=".warn-work", help="downloads and warn-scraper output (not committed)")
    p.add_argument("--states", default=",".join(config.STATE_CODES), help="comma-separated state codes")
    p.add_argument("--today", help="run date YYYY-MM-DD (default: today, UTC)")
    p.add_argument("--skip-feed", action="store_true", help="don't download the WARN Feed")
    p.add_argument("--feed-csv", help="use this WARN Feed CSV instead of downloading (tests, local runs)")
    p.add_argument("--skip-scraper", action="store_true", help="don't run warn-scraper")
    p.add_argument("--scraper-dir", help="use warn-scraper CSVs already in this folder instead of running it")
    p.add_argument("--max-feed-age-days", type=int, default=config.FEED_MAX_AGE_DAYS)
    p.add_argument("--index-budget", type=int, default=config.INDEX_URL_BUDGET, help="indexed URLs across the WARN section")
    p.add_argument("--annotations", default=os.path.join(HERE, "layoffsfyi_annotations.csv"))
    p.add_argument("--overrides", default=os.path.join(HERE, "index_overrides.csv"))
    p.add_argument("--manual-dir", default=os.path.join(HERE, "manual"), help="state files downloaded by hand, used when a direct source fails")
    p.add_argument("--known-outages", default=os.path.join(HERE, "known_outages.csv"), help="failures that shouldn't fail the workflow yet")
    p.add_argument("--fixture", action="store_true", help="mark the output as fixture data (local development only)")
    p.add_argument("--github-annotations", action="store_true", help="print ::warning:: lines for GitHub Actions")
    return p.parse_args(argv)


def _annotate(enabled: bool, level: str, title: str, message: str) -> None:
    print(("::%s title=%s::%s" % (level, title, message)) if enabled else "%s: %s: %s" % (level.upper(), title, message))


def run(args) -> int:
    today = dt.date.fromisoformat(args.today) if args.today else dt.datetime.utcnow().date()
    run_date = today.isoformat()
    states = [s.strip().upper() for s in args.states.split(",") if s.strip()]
    unknown = [s for s in states if s not in config.STATES]
    if unknown:
        print("Unknown states: %s (pages exist only for %s)" % (unknown, ", ".join(config.STATE_CODES)), file=sys.stderr)
        return 1
    os.makedirs(args.work_dir, exist_ok=True)

    prev_notices, prev_companies, prev_changes, prev_meta, reset = load_previous(args.data_dir, args.fixture)
    prev_sources = prev_meta.get("sources") or {}
    sources: Dict[str, dict] = {}
    gh = args.github_annotations

    # ── WARN Feed ──
    if args.feed_csv:
        feed = FeedResult(status="ok", via="local", release_tag="local-file", csv_path=args.feed_csv, license_source="local file (not checked)")
    elif args.skip_feed:
        feed = FeedResult(status="skipped", reason="--skip-feed")
    else:
        feed = fetch_feed(args.work_dir, today, args.max_feed_age_days)
    feed_rows: List = []
    feed_meta = feed.to_meta()
    if feed.status == "ok":
        try:
            feed_rows, counts = parse_feed_csv(feed.csv_path, states)
            feed_meta.update(rows=len(feed_rows), rows_by_state=counts, last_success=run_date)
            prev_sha = (prev_sources.get("warn-feed") or {}).get("license_sha256")
            if prev_sha and feed.license_sha256 and prev_sha != feed.license_sha256:
                feed_meta["license_changed_on"] = run_date
                _annotate(gh, "warning", "WARN Feed", "license text changed since the last run; it still reads as CC BY 4.0, but check it")
        except ValueError as e:
            feed_meta.update(status="failed", reason=str(e))
            _annotate(gh, "warning", "WARN Feed", str(e))
    else:
        feed_meta["last_success"] = (prev_sources.get("warn-feed") or {}).get("last_success")
        level = "error" if feed.status == "license-check-failed" else "warning"
        _annotate(gh, level, "WARN Feed %s" % feed.status, feed.reason or "")
    sources["warn-feed"] = feed_meta

    # ── warn-scraper (state-direct) ──
    if args.scraper_dir:
        statuses = collect_existing(states, args.scraper_dir)
    elif args.skip_scraper:
        statuses = {st: {"status": "skipped", "reason": "--skip-scraper"} for st in states}
    else:
        out_dir, cache_dir = os.path.join(args.work_dir, "scraper-out"), os.path.join(args.work_dir, "scraper-cache")
        statuses = run_scraper([st for st in states if st not in config.DIRECT_STATES], out_dir, cache_dir)
        last = {st: (prev_sources.get("state-direct:%s" % st) or {}).get("last_success") for st in states}
        statuses.update(run_direct([st for st in states if st in config.DIRECT_STATES], out_dir, cache_dir, today, last, args.manual_dir))
    direct_rows: List = []
    for st in states:
        key = "state-direct:%s" % st
        status = dict(statuses.get(st) or {"status": "skipped"})
        meta = {"status": status.get("status"), "agency": config.STATES[st]["agency"], "url": config.STATES[st]["warn_url"]}
        if status.get("status") == "ok":
            rows, info = parse_scraper_csv(st, status["path"])
            if info.get("problem"):
                meta.update(status="failed", reason="%s; header: %s" % (info["problem"], info.get("header")))
            else:
                direct_rows.extend(rows)
                meta.update(rows=len(rows), skipped_rows=info.get("skipped_rows", 0), columns=info.get("mapping"), last_success=status.get("as_of") or run_date)
                meta.update({k: status[k] for k in ("via", "live_error") if status.get(k)})
                if info.get("conflicting_counts"):
                    meta["conflicting_counts"] = info["conflicting_counts"]
        else:
            meta["reason"] = status.get("reason")
        if meta["status"] != "ok":
            meta["last_success"] = (prev_sources.get(key) or {}).get("last_success")
            _annotate(gh, "warning", "warn-scraper %s" % st, meta.get("reason") or meta["status"])
        sources[key] = meta

    # A source is "healthy" (its missing notices can be marked no longer listed) only if it
    # worked and returned a plausible number of rows compared with last time.
    healthy = set()
    for key, meta in sources.items():
        # The baseline outlives failed and partial runs, so a short list can't become the new normal
        # overnight and withdraw everything that's missing from it.
        prev = prev_sources.get(key) or {}
        before = prev.get("rows_baseline") or prev.get("rows") or 0
        if meta.get("status") != "ok":
            if before:
                meta["rows_baseline"] = before
            continue
        if before and (meta.get("rows") or 0) < config.MIN_SOURCE_ROW_RATIO * before:
            meta["rows_baseline"] = before
            meta["suspicious"] = "returned %s rows, down from %s" % (meta.get("rows"), before)
            _annotate(gh, "warning", key, meta["suspicious"] + "; not marking its missing notices as no longer listed")
            continue
        healthy.add(key)

    known, problems = load_known_outages(args.known_outages, today)
    for problem in problems:
        _annotate(gh, "warning", "known_outages.csv", problem)
    track_failures(sources, prev_sources, prev_meta.get("generated_on"), today)
    failing = alerts(sources, known, today)
    for line in failing:
        _annotate(gh, "error", "WARN source down", line)

    covers_from: Dict[str, str] = {}
    for r in direct_rows + feed_rows:
        key = "state-direct:%s" % r.state if r.origin == ORIGIN_STATE else "warn-feed"
        if r.anchor_date:
            # From 1 January of the earliest row's year: lists are trimmed by the year.
            covers_from[key] = min(covers_from.get(key, "9999"), r.anchor_date[:4])
    covers_from.update({"state-direct:%s" % st: s["covers_from"] for st, s in statuses.items() if s.get("covers_from")})

    rows, dropped = prefer_state_direct(dedupe(direct_rows + feed_rows))
    sources["warn-feed"]["rows_replaced_by_state_rows"] = dropped
    current = [n for n in (build_notice(c) for c in fold(rows)) if in_window(n, today)]

    if not current and not prev_notices:
        print("No usable WARN data and no earlier data: nothing written.", file=sys.stderr)
        return 1

    result = merge(current, prev_notices, today, healthy, prev_companies, covers_from)
    apply_annotations(result.notices, load_annotations(args.annotations))
    gate_counts = apply_gates(result.notices, today, args.index_budget, overrides=load_overrides(args.overrides))
    companies = build_companies(result.notices, prev_companies, today)
    changes = trim_changes(result.changes + prev_changes, today)

    by_state: Dict[str, dict] = {}
    for n in result.notices:
        s = by_state.setdefault(n["state"], {"notices": 0, "indexable": 0, "state_direct": 0, "warn_feed": 0})
        s["notices"] += 1
        s["indexable"] += 1 if n["indexable"] else 0
        s["state_direct" if source_key(n).startswith("state-direct") else "warn_feed"] += 1

    changed = bool(result.changes or result.revisions) or reset
    meta = {
        "schema_version": SCHEMA_VERSION,
        "fixture": bool(args.fixture),
        "generated_on": run_date,
        "data_changed_on": run_date if changed else (prev_meta.get("data_changed_on") or run_date),
        "states": states,
        "sources": sources,
        "counts": dict(gate_counts, notices=len(result.notices), companies=len(companies), by_state=by_state),
        "index_budget": args.index_budget,
        "window_days": config.WINDOW_DAYS,
        "credit": "%s; state agencies as listed on each notice; layoffs.fyi where noted" % config.FEED_CREDIT,
    }

    if reset:
        rev = os.path.join(args.data_dir, "revisions.csv")
        if os.path.isfile(rev):
            os.remove(rev)
    write_all(args.data_dir, meta, result.notices, companies, changes, result.revisions)

    summary = "WARN %s: %d notices (%d indexable), %d companies, %d changes today. Feed: %s. Scraper: %s." % (
        run_date,
        len(result.notices),
        gate_counts["indexable_notices"],
        len(companies),
        len(result.changes),
        sources["warn-feed"].get("status"),
        ", ".join("%s %s" % (st, sources["state-direct:%s" % st]["status"]) for st in states),
    )
    print(summary)
    step_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if step_summary:
        with open(step_summary, "a", encoding="utf-8") as f:
            f.write("### WARN data refresh\n\n%s\n\n| Source | Status | Rows | Last success | Note |\n|---|---|---|---|---|\n" % summary)
            for key, m in sources.items():
                f.write("| %s | %s | %s | %s | %s |\n" % (key, m.get("status"), m.get("rows", ""), m.get("last_success") or "never", (m.get("known_outage") or m.get("reason") or m.get("suspicious") or m.get("live_error") or "").replace("|", "/")[:200]))
            if failing:
                f.write("\n**Needs attention:**\n\n%s\n" % "\n".join("- %s" % line for line in failing))
    if sources["warn-feed"].get("status") == "license-check-failed":
        return 3
    return 4 if failing else 0


def main(argv=None) -> int:
    return run(parse_args(argv))


if __name__ == "__main__":
    sys.exit(main())
