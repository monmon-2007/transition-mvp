"""Constants for the WARN pipeline. Change thresholds here, not in the code that uses them."""

from __future__ import annotations

# The six states with notice pages and hubs (report edge 19). Others are build-later.
STATES = {
    "CA": {
        "name": "California",
        "slug": "california",
        "agency": "California Employment Development Department",
        "warn_url": "https://edd.ca.gov/en/jobs_and_training/Layoff_Services_WARN/",
    },
    "NY": {
        "name": "New York",
        "slug": "new-york",
        "agency": "New York State Department of Labor",
        # Notices from 1 Apr 2025 are on the dashboard; earlier ones on the legacy list.
        "warn_url": "https://dol.ny.gov/warn-dashboard",
    },
    "TX": {
        "name": "Texas",
        "slug": "texas",
        "agency": "Texas Workforce Commission",
        "warn_url": "https://www.twc.texas.gov/data-reports/warn-notice",
    },
    "WA": {
        "name": "Washington",
        "slug": "washington",
        "agency": "Washington State Employment Security Department",
        "warn_url": "https://esd.wa.gov/about-employees/WARN",
    },
    "NJ": {
        "name": "New Jersey",
        "slug": "new-jersey",
        "agency": "New Jersey Department of Labor and Workforce Development",
        "warn_url": "https://www.nj.gov/labor/business-services/layoffs-and-closing/file-warn-notice/",
    },
    "IL": {
        "name": "Illinois",
        "slug": "illinois",
        "agency": "Illinois Department of Commerce and Economic Opportunity",
        "warn_url": "https://dceo.illinois.gov/workforcedevelopment/warn.html",
    },
}
STATE_CODES = tuple(STATES)

# ── WARN Feed (CC BY 4.0) ──────────────────────────────────────────────────────
FEED_REPO = "APVentureEngine/warn-act-notices"
FEED_RELEASE_API = "https://api.github.com/repos/%s/releases/latest" % FEED_REPO
FEED_LICENSE_API = "https://api.github.com/repos/%s/license" % FEED_REPO
FEED_ASSET_NAME = "warn_notices.csv"
FEED_HF_API = "https://huggingface.co/api/datasets/APProjects/us-warn-act-layoffs-notices-daily"
FEED_HF_CSV = (
    "https://huggingface.co/datasets/APProjects/us-warn-act-layoffs-notices-daily/resolve/main/data/warn_notices.csv"
)
FEED_CREDIT = "WARN Feed (CC BY 4.0), github.com/APVentureEngine/warn-act-notices"
FEED_LICENSE_SPDX = "CC-BY-4.0"
# The feed claims daily rebuilds; anything older than this is treated as stale and skipped.
FEED_MAX_AGE_DAYS = 7

# Never ingest these: all rights reserved / terms ban scraping and redistribution (report rejects table).
FORBIDDEN_HOSTS = ("warntracker.com", "laborcurrent.com")

# ── warn-scraper (Apache-2.0) ──────────────────────────────────────────────────
SCRAPER_COMMAND = "warn-scraper"
SCRAPER_TIMEOUT_SECONDS = 20 * 60
# Read from the agency's own files by warnlib/direct.py instead (the reasons are in that module).
DIRECT_STATES = ("CA", "TX")

# ── Alerts ─────────────────────────────────────────────────────────────────────
# A source failing for this many days fails the workflow, unless known_outages.csv lists it.
SOURCE_ALERT_DAYS = 3

# ── Normalizing, folding, keeping ──────────────────────────────────────────────
# Same state, company and location with notice dates within this many days fold into one notice.
FOLD_WINDOW_DAYS = 30
# Notices older than this (by their latest date) leave the data set.
WINDOW_DAYS = 730
# Notices no longer listed by their source are kept (noindex) this long, then removed.
NO_LONGER_LISTED_KEEP_DAYS = 180
# If a source returns fewer than this share of the rows it returned last time, the run
# doesn't mark that source's missing notices as "no longer listed" (likely a partial scrape).
MIN_SOURCE_ROW_RATIO = 0.5
# Change log entries kept in changes.json (revisions.csv keeps everything).
CHANGES_KEEP_DAYS = 365
CHANGES_MAX = 10000

# ── Indexing gates (report edge 19; proposals to tune in Search Console) ──────
INDEX_MIN_EMPLOYEES = 50
INDEX_NOTICE_MAX_AGE_MONTHS = 18
# About 500 indexed URLs at launch across /layoffs, the six hubs, company and notice pages.
INDEX_URL_BUDGET = 500
# States whose pages the site lets search engines index. Keep it the same as OPEN_WARN_STATES in
# src/components/distribution/site.ts (warn.test.ts compares them): a closed state's pages would
# use up the budget without ever being indexed.
OPEN_STATES = ("CA", "WA")
# /layoffs plus six state hubs always count against the budget.
INDEX_FIXED_URLS = 1 + len(STATES)

USER_AGENT = "warn-data-pipeline/1.0"
