# WARN data pipeline

Builds `src/data/warn/` from public WARN notices for the six states with pages (CA, NY, TX,
WA, NJ, IL). Runs daily on GitHub Actions (`.github/workflows/warn-daily.yml`), never on
Vercel cron. Python 3.10+ with warn-scraper, openpyxl and pdfplumber (`requirements.txt`).

```bash
python3 scripts/warn/pipeline.py --data-dir src/data/warn          # full run (network)
python3 -m pytest -q scripts/warn/tests                            # tests (no network)
python3 -m unittest discover -s scripts/warn/tests -t scripts/warn # same tests without pytest
```

## Sources and licenses

| Source | License | How it's used |
|---|---|---|
| [warn-scraper](https://github.com/biglocalnews/warn-scraper) (Big Local News) | Apache-2.0 (the tool) | Run per state for NY, WA, NJ and IL; rows come from each state agency's own WARN list ("state-direct"). |
| California EDD and Texas TWC files | Public state records | Read straight from the agency's page by `warnlib/direct.py` (also "state-direct"). warn-scraper drops the address in California's PDFs and hides why Texas fails. |
| [WARN Feed](https://github.com/APVentureEngine/warn-act-notices) (Hugging Face mirror `APProjects/us-warn-act-layoffs-notices-daily`) | CC BY 4.0 | Latest release CSV, only after the license and release-date checks pass. Used where no state-direct row matches. Credit: "WARN Feed (CC BY 4.0)". |
| layoffs.fyi | "free to use with attribution" | Hand-curated `layoffsfyi_annotations.csv` only (links, never scraped). |

Never add WARNTracker or LaborCurrent data: their terms reserve all rights or ban scraping and
redistribution. `warnlib/http.py` refuses both hosts.

## What a run does

1. **WARN Feed**: reads the latest GitHub release; skips the feed if it's older than
   `--max-feed-age-days` (7) or its license isn't CC BY 4.0 (checked before anything is
   downloaded; the license file's SHA-256 is recorded and a change is flagged). Falls back to
   the Hugging Face mirror if GitHub can't be read. Verifies the asset's SHA-256.
   *As of 23 Dec 2026 the project hasn't published since `data-2026-09-24`, so the feed is skipped.*
2. **States**: California and Texas are downloaded directly: the current files plus those inside the
   two-year window. For the rest, `warn-scraper {ST} --data-dir … --cache-dir …` once per state, so one
   broken state can't sink the others. Each state's columns are mapped explicitly
   (`warnlib/scraper.py`); a file whose columns can't be mapped is reported, never guessed.
3. Normalizes names, dates (ISO; New Jersey's "Month Posted" keeps month precision) and
   counts; drops feed rows that match a state-direct row; folds filings (same state,
   company and place, notice dates within 30 days of the first filing) into one notice and
   counts them as described under "Several filings on one notice".
4. Merges with the previous data: stable notice ids, company slugs and URLs; statuses
   `current`, `amended`, `no-longer-listed` (only when that source worked and returned at
   least half of its previous row count); change log and revisions.
5. Indexing gates and the ~500-URL budget (below), then writes the four files.

Exit codes: `0` written; `3` written but the WARN Feed license check failed; `4` written but a
source has failed for 3 or more days; `1` nothing written. The workflow fails on 3 and 4 after
committing, so the good data still ships and GitHub emails you.

## Several filings on one notice

States list one row per site or round and don't label amendments. `warnlib/fold.py` decides, and
records it as `relation` on each entry of `filings[]`:

| Rows | Treated as | Count |
|---|---|---|
| Different street addresses | `additional-site` | added |
| Same notice date (no later filing) | `additional-site` or `additional-round` | added |
| Later notice, same site, new layoff date and new count | `additional-round` | added |
| Later filing, same site, and the same layoff date or the same count | `amendment` | replaces |
| Type says "amended", "revised", "rescinded"... | `amendment` | replaces |

`status` is `amended` only when there is an `amendment`. `employees_max` is the largest total at any
point. `site_address` is on each filing; it isn't part of a notice's id, so URLs don't depend on it.
The "later notice" rows are judgment calls: when it matters, check the state's own list.

## When the workflow fails

The job summary lists each source, its last success and the reason. A source counts as failing when
it errors, returns under half its usual rows, or its hand-loaded files are 3 or more days old.

- **"refused this machine"**: the state blocks GitHub's servers. Don't work around it with proxies
  or browser impersonation. Either ask the agency for access (Texas: warn.list@twc.texas.gov), or
  download the files from its WARN page in your browser, commit them unchanged to
  `scripts/warn/manual/{TX or CA}/{YYYY-MM-DD}/` (the download date), and rerun. Include every file
  for the last two years: Texas's yearly spreadsheets, or California's spreadsheet and two PDFs.
  They're used only while the live source fails and only if newer than the last success.
- **Columns or layout changed**: update `STATE_PREFERENCES` in `warnlib/scraper.py` or the headers in
  `warnlib/direct.py`, with a captured sample in `tests/fixtures/captured/`.
- **Waiting on someone else**: add `source,until,reason` to `known_outages.csv`, for example
  `warn-feed,2027-01-31,upstream stopped publishing`. The end date is required; after it, the
  workflow fails again.
- **New York every January**: its dashboard lists one calendar year, so the row count drops and the
  source is flagged. Last year's notices are kept, not withdrawn. Add a known outage.

## Outputs (`src/data/warn/`)

| File | Contents |
|---|---|
| `notices.json` | `meta` (sources, statuses, counts, credit) and one record per folded notice: report schema (`notice_id`, `state`, `company_as_filed`, `company_canonical`, `company_slug`, `dba`, `location_as_filed`, `city`, `county`, `employees_affected`, `notice_date`, `effective_date`, `notice_type`, `source_name`, `source_url`, `origin`, `first_seen`, `last_seen`, `status`) plus `url_key`, `filings[]`, `employees_max`, `closure`, `updated_on`, `indexable`, `not_indexable_reasons`, `indexed_since`, `layoffsfyi`. |
| `companies.json` | One record per company page. |
| `changes.json` | The last 365 days of changes (added, amended, updated, no-longer-listed, relisted, removed). |
| `revisions.csv` | Append-only field-level history, for corrections and audits. |

- `last_seen` changes only when the notice changes or drops out; the daily check date for
  current notices is `meta.sources[...].last_success`.
- `updated_on` changes only when a tracked fact changes; sitemaps use it as `lastmod`.
- `meta.fixture: true` marks made-up local development data. Fixture data is never indexed,
  shows a "sample data" banner, and a real run discards it (and its revisions).

## Indexing gates

A notice page is `indexable` only if its state is one of the six, 50+ employees were filed or
it's a closure, the notice date is within 18 months, it has an effective date, it's still
listed, and no override removes it. About 500 URLs (`/layoffs`, six hubs, company and notice
pages) are then filled in this order: open states only (`OPEN_STATES` in `warnlib/config.py`)
before closed ones; layoffs that haven't happened yet, largest first; pages already indexed;
layoffs.fyi-annotated companies; the most recent layoffs. So a new upcoming layoff replaces
the one furthest in the past. To open a state, change `OPEN_STATES` and the site's list together. The site adds two render-time conditions: the
state's rule block exists (`src/lib/rules` final-pay and unemployment rows) and the
state is open (`OPEN_WARN_STATES` in `src/components/distribution/site.ts`).

These thresholds are proposals to tune in Search Console. `search_console.py` reads the
Pages export: it lists notice pages with no impressions after 90 days (`--write` appends
them to `index_overrides.csv`) and checks the "30% earn impressions within 60 days" rule for
growing the budget 25% (`--index-budget`).

## Hand-maintained files

- `layoffsfyi_annotations.csv`: `company_slug,industry,layoffsfyi_url,note,checked_on`. Add
  tech companies you've checked on layoffs.fyi; links must be layoffs.fyi URLs.
- `known_outages.csv`: `source,until,reason`, failures that shouldn't fail the workflow yet.
- `manual/{ST}/{YYYY-MM-DD}/`: California or Texas files downloaded in a browser.
- `index_overrides.csv`: `url_path,action,reason,date` with `action` = `noindex`.

## Setup for the founder

1. Push this repository to GitHub with Actions enabled. Settings > Actions > General >
   Workflow permissions: **Read and write**. If the default branch is protected, let
   `github-actions[bot]` push (or change the workflow to open a pull request).
2. Optional secret `VERCEL_DEPLOY_HOOK_URL` (Vercel > Project > Settings > Git > Deploy
   Hooks). If Vercel already deploys every push to the default branch, leave it unset: the
   data commit triggers the deploy, and a hook would deploy twice.
3. Run the workflow once by hand (Actions > WARN data (daily) > Run workflow) and read the
   job summary: each source's status and row count, and which columns each state mapped.
4. After the first successful run, pin warn-scraper in `requirements.txt` to the version
   that worked (`pip freeze | grep warn-scraper`).
5. Spot-check 10 newly indexed notices a week against the state's own list (report QA).

Private repositories get 2,000 free Actions minutes a month on GitHub Free; this job
needs roughly 5–15 minutes a day. The report's plan of a separate public data repository
(`novapivots-warn-data`, unlimited free minutes) also works: move `scripts/warn` and the
workflow there and have it open a pull request here.

## Known limits

- **Texas** refuses GitHub's servers (warn-scraper issues 767 and 800 report bot protection), so
  expect it to fail in the workflow unless its files are added by hand. It reads fine elsewhere.
- **California** started failing in the workflow on 9 Dec 2026 while the same requests worked from a
  home connection. The old error didn't say which URL or status; the new one does.
- **Illinois** publishes no layoff date (its "Impact Date" is for federal Trade petitions), so its
  notices have no effective date and can't be indexed.
- **New Jersey** publishes only a month name with no year, so its notices have no notice date and
  can't be indexed.
