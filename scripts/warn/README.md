# WARN data pipeline

Builds `src/data/warn/` from public WARN notices for the six states with pages (CA, NY, TX,
WA, NJ, IL). Runs daily on GitHub Actions (`.github/workflows/warn-daily.yml`), never on
Vercel cron. Standard-library Python 3.9+; the only third-party package is warn-scraper.

```bash
python3 scripts/warn/pipeline.py --data-dir src/data/warn          # full run (network)
python3 -m pytest -q scripts/warn/tests                            # tests (no network)
python3 -m unittest discover -s scripts/warn/tests -t scripts/warn # same tests without pytest
```

## Sources and licenses

| Source | License | How it's used |
|---|---|---|
| [warn-scraper](https://github.com/biglocalnews/warn-scraper) (Big Local News) | Apache-2.0 (the tool) | Run per state; rows come from each state agency's own WARN list. Primary for all six states ("state-direct"). |
| [WARN Feed](https://github.com/APVentureEngine/warn-act-notices) (Hugging Face mirror `APProjects/us-warn-act-layoffs-notices-daily`) | CC BY 4.0 | Latest release CSV, only after the license and release-date checks pass. Used where no state-direct row matches. Credit: "WARN Feed (CC BY 4.0)". |
| layoffs.fyi | "free to use with attribution" | Hand-curated `layoffsfyi_annotations.csv` only (links, never scraped). |

Never add WARNTracker or LaborCurrent data: their terms reserve all rights or ban scraping and
redistribution. `warnlib/http.py` refuses both hosts.

## What a run does

1. **WARN Feed**: reads the latest GitHub release; skips the feed if it's older than
   `--max-feed-age-days` (7) or its license isn't CC BY 4.0 (checked before anything is
   downloaded; the license file's SHA-256 is recorded and a change is flagged). Falls back to
   the Hugging Face mirror if GitHub can't be read. Verifies the asset's SHA-256.
   *As of 28 Nov 2026 the latest release is `data-2026-09-24`, so the feed is skipped as stale.*
2. **warn-scraper**: `warn-scraper {ST} --data-dir … --cache-dir …` once per state, so one
   broken state can't sink the others. Each state's columns are mapped explicitly
   (`warnlib/scraper.py`); a file whose columns can't be mapped is reported, never guessed.
3. Normalizes names, dates (ISO; New Jersey's "Month Posted" keeps month precision) and
   counts; drops feed rows that match a state-direct row; folds amendments (same state,
   company and location, notice dates within 30 days of the first filing).
4. Merges with the previous data: stable notice ids, company slugs and URLs; statuses
   `current`, `amended`, `no-longer-listed` (only when that source worked and returned at
   least half of its previous row count); change log and revisions.
5. Indexing gates and the ~500-URL budget (below), then writes the four files.

Exit codes: `0` written; `3` written but the WARN Feed license check failed (the workflow
then fails after committing, so you notice); `1` nothing written.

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
listed, and no override removes it. Pages already indexed keep their place, then
layoffs.fyi-annotated companies, then the newest notices, until about 500 URLs (`/layoffs`,
six hubs, company and notice pages) are used. The site adds two render-time conditions: the
state's rule block exists (`src/lib/rules` final-pay and unemployment rows) and a named
reviewer is set (`src/components/distribution/site.ts`).

These thresholds are proposals to tune in Search Console. `search_console.py` reads the
Pages export: it lists notice pages with no impressions after 90 days (`--write` appends
them to `index_overrides.csv`) and checks the "30% earn impressions within 60 days" rule for
growing the budget 25% (`--index-budget`).

## Hand-maintained files

- `layoffsfyi_annotations.csv`: `company_slug,industry,layoffsfyi_url,note,checked_on`. Add
  tech companies you've checked on layoffs.fyi; links must be layoffs.fyi URLs.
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

## Not verified yet

- warn-scraper was not run on this machine: the CLI syntax and output file names come from
  its docs and source. New York's scraper reads the post-April-2025 Tableau dashboard
  export, and its own code comment says that URL returned 403 in 2026; if the NY row in the
  job summary fails, New York has only WARN Feed rows (stale) until it's fixed upstream or
  notices are downloaded from https://dol.ny.gov/warn-dashboard by hand.
- Washington, Illinois and New York headers weren't visible in the scraper code (they come
  from the state's own table or export), so their mappings use generic synonyms. The job
  summary shows what each state mapped.
