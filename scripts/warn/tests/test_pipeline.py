"""End-to-end runs on fixture inputs (fictional companies), no network."""

import csv
import io
import json
import os
import shutil
import tempfile
import unittest
from contextlib import redirect_stdout
from unittest import mock

import pipeline

HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.path.join(HERE, "fixtures")


def run(data, work, today, *extra):
    out = io.StringIO()
    with redirect_stdout(out):
        code = pipeline.main(["--data-dir", data, "--work-dir", work, "--today", today, *extra])
    return code, out.getvalue()


def load(data):
    with open(os.path.join(data, "notices.json")) as f:
        notices = json.load(f)
    with open(os.path.join(data, "companies.json")) as f:
        companies = json.load(f)
    with open(os.path.join(data, "changes.json")) as f:
        changes = json.load(f)
    return notices, companies, changes


def fake_sources(texas):
    """Every state from the day-1 fixtures, except Texas."""

    def scraper(states, *_):
        return {st: {"status": "ok", "path": os.path.join(FIX, "scraper_day1", "%s.csv" % st.lower())} for st in states}

    def direct(states, *_):
        return dict(scraper(states), TX=texas)

    return mock.patch.multiple(pipeline, run_scraper=scraper, run_direct=direct)


class PipelineTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp)
        self.data = os.path.join(self.tmp, "data")
        self.work = os.path.join(self.tmp, "work")
        # No hand-maintained inputs unless a test writes them.
        self.no_files = ["--annotations", os.path.join(self.tmp, "none.csv"), "--overrides", os.path.join(self.tmp, "none2.csv")]

    def day1(self, *extra):
        return run(self.data, self.work, "2026-11-20", "--feed-csv", os.path.join(FIX, "warn_feed_sample.csv"), "--scraper-dir", os.path.join(FIX, "scraper_day1"), *self.no_files, *extra)

    def day2(self, *extra):
        return run(self.data, self.work, "2026-11-28", "--skip-feed", "--scraper-dir", os.path.join(FIX, "scraper_day2"), *self.no_files, *extra)

    def by_key(self, notices):
        return {(n["company_slug"], n["url_key"]): n for n in notices["notices"]}

    def test_first_run_schema_sources_and_gates(self):
        code, _ = self.day1()
        self.assertEqual(code, 0)
        notices, companies, changes = load(self.data)
        meta = notices["meta"]
        self.assertEqual(meta["sources"]["warn-feed"]["status"], "ok")
        self.assertEqual(meta["sources"]["warn-feed"]["rows_replaced_by_state_rows"], 2)
        self.assertEqual({k for k in meta["sources"] if k.startswith("state-direct")}, {"state-direct:%s" % s for s in ("CA", "NY", "TX", "WA", "NJ", "IL")})
        self.assertFalse(meta["fixture"])

        n = self.by_key(notices)
        schema = {"notice_id", "state", "company_as_filed", "company_canonical", "company_slug", "dba", "location_as_filed", "city", "county",
                  "employees_affected", "notice_date", "effective_date", "notice_type", "source_name", "source_url", "origin", "first_seen",
                  "last_seen", "status", "url_key", "indexable"}
        for rec in notices["notices"]:
            self.assertTrue(schema <= set(rec), schema - set(rec))
        self.assertNotIn(("example-oregon-mill", "or-2026-11-23"), n)  # not one of the six states
        self.assertEqual(n[("sample-media-group", "ny-2027-01-04")]["origin"], "warn-feed")
        self.assertEqual(n[("example-robotics", "ca-2027-01-15")]["origin"], "state-direct")
        # Same company in two states shares one page; another legal form gets its own slug.
        robotics = next(c for c in companies["companies"] if c["company_slug"] == "example-robotics")
        self.assertEqual(robotics["states"], ["CA", "WA"])
        self.assertIn("example-cloud-systems-nj", {c["company_slug"] for c in companies["companies"]})
        # Gates.
        self.assertTrue(n[("sample-semiconductor", "ca-2026-11-30")]["indexable"])
        self.assertTrue(n[("sample-health-technologies", "ny-2027-02-10")]["indexable"])  # 30 people, but a closure
        self.assertEqual(n[("fixture-logistics", "il-2027-01-05")]["not_indexable_reasons"], ["under-50-and-not-closure"])
        self.assertEqual(n[("example-manufacturing", "ca-2025-02-01")]["not_indexable_reasons"], ["notice-older-than-18-months"])
        self.assertEqual(n[("demo-devices", "tx-notice-2026-11-13")]["not_indexable_reasons"], ["no-effective-date"])
        self.assertEqual(n[("demo-data-services", "nj-2027-02-15")]["notice_date_precision"], "month")
        self.assertEqual(len(changes["changes"]), len(notices["notices"]))
        self.assertTrue(all(c["kind"] == "added" and c["company_slug"] and c["url_key"] for c in changes["changes"]))

    def test_second_run_amends_updates_and_withdraws_with_stable_urls(self):
        self.day1()
        before = self.by_key(load(self.data)[0])
        code, out = self.day2()
        self.assertEqual(code, 0)
        notices, companies, changes = load(self.data)
        after = self.by_key(notices)
        self.assertEqual(set(before), set(after))  # every URL survives

        amended = after[("example-robotics", "ca-2027-01-15")]  # URL keeps the original effective date
        self.assertEqual((amended["status"], amended["effective_date"], amended["employees_affected"]), ("amended", "2027-02-01", 150))
        self.assertEqual(len(amended["filings"]), 2)
        self.assertEqual(amended["updated_on"], "2026-11-28")
        self.assertEqual(amended["first_seen"], "2026-11-20")

        gone = after[("demo-retail-holdings", "tx-2026-12-31")]
        self.assertEqual(gone["status"], "no-longer-listed")
        self.assertFalse(gone["indexable"])

        # The feed was skipped today, so its notice is carried forward, not withdrawn.
        feed_only = after[("sample-media-group", "ny-2027-01-04")]
        self.assertEqual((feed_only["status"], feed_only["updated_on"]), ("current", "2026-11-20"))
        self.assertEqual(notices["meta"]["sources"]["warn-feed"]["status"], "skipped")

        unchanged = after[("example-fintech", "il-2027-01-15")]
        self.assertEqual((unchanged["updated_on"], unchanged["last_seen"]), ("2026-11-20", "2026-11-20"))

        kinds = sorted(c["kind"] for c in changes["changes"] if c["date"] == "2026-11-28")
        self.assertEqual(kinds, ["amended", "no-longer-listed", "updated"])
        with open(os.path.join(self.data, "revisions.csv")) as f:
            rows = list(csv.DictReader(f))
        self.assertIn(("employees_affected", "210", "225"), {(r["field"], r["old_value"], r["new_value"]) for r in rows})

    def test_rerun_with_same_inputs_changes_nothing_but_the_run_date(self):
        self.day1()
        first = load(self.data)
        run(self.data, self.work, "2026-11-21", "--feed-csv", os.path.join(FIX, "warn_feed_sample.csv"), "--scraper-dir", os.path.join(FIX, "scraper_day1"), *self.no_files)
        second = load(self.data)
        strip = lambda d: [dict(n, indexed_since=None) for n in d["notices"]]  # noqa: E731
        self.assertEqual(strip(first[0]), strip(second[0]))
        self.assertEqual(second[0]["meta"]["data_changed_on"], "2026-11-20")
        self.assertEqual(second[0]["meta"]["generated_on"], "2026-11-21")

    def test_partial_scrape_does_not_withdraw_notices(self):
        self.day1()
        thin = os.path.join(self.tmp, "thin")
        shutil.copytree(os.path.join(FIX, "scraper_day1"), thin)
        with open(os.path.join(thin, "ca.csv")) as f:
            lines = f.readlines()
        with open(os.path.join(thin, "ca.csv"), "w") as f:
            f.writelines(lines[:2])  # header + 1 of 4 rows
        code, out = run(self.data, self.work, "2026-11-21", "--skip-feed", "--scraper-dir", thin, *self.no_files)
        notices = load(self.data)[0]
        self.assertIn("suspicious", notices["meta"]["sources"]["state-direct:CA"])
        ca = [n for n in notices["notices"] if n["state"] == "CA"]
        self.assertEqual(len(ca), 4)
        self.assertTrue(all(n["status"] != "no-longer-listed" for n in ca))

    def test_a_short_list_does_not_become_the_baseline(self):
        self.day1()
        thin = os.path.join(self.tmp, "thin")
        shutil.copytree(os.path.join(FIX, "scraper_day1"), thin)
        with open(os.path.join(thin, "ca.csv")) as f:
            lines = f.readlines()
        with open(os.path.join(thin, "ca.csv"), "w") as f:
            f.writelines(lines[:2])
        for day in ("2026-11-21", "2026-11-22"):
            run(self.data, self.work, day, "--skip-feed", "--scraper-dir", thin, *self.no_files)
            notices = load(self.data)[0]
            self.assertIn("suspicious", notices["meta"]["sources"]["state-direct:CA"])
            self.assertTrue(all(n["status"] != "no-longer-listed" for n in notices["notices"] if n["state"] == "CA"))

    def test_a_source_down_for_days_fails_the_run_but_still_writes(self):
        outages = os.path.join(self.tmp, "outages.csv")
        args = ["--skip-feed", "--known-outages", outages, *self.no_files]
        with fake_sources({"status": "failed", "reason": "refused this machine (HTTP 403)"}):
            self.assertEqual([run(self.data, self.work, "2026-11-2%d" % d, *args)[0] for d in (0, 1, 2)], [0, 0, 0])
            code, out = run(self.data, self.work, "2026-11-23", "--github-annotations", *args)
            self.assertEqual(code, 4)
            self.assertIn("::error title=WARN source down::state-direct:TX has not worked for 3 days", out)
            self.assertEqual(load(self.data)[0]["meta"]["generated_on"], "2026-11-23")
            with open(outages, "w") as f:
                f.write("source,until,reason\nstate-direct:TX,2026-11-30,asked TWC\n")
            self.assertEqual(run(self.data, self.work, "2026-11-24", *args)[0], 0)
            self.assertEqual(run(self.data, self.work, "2026-12-01", *args)[0], 4)

    def test_budget_and_annotations(self):
        ann = os.path.join(self.tmp, "ann.csv")
        with open(ann, "w") as f:
            f.write("company_slug,industry,layoffsfyi_url,note,checked_on\nexample-fintech,Fintech,https://layoffs.fyi/,,2026-11-20\n")
        run(self.data, self.work, "2026-11-20", "--skip-feed", "--scraper-dir", os.path.join(FIX, "scraper_day1"),
            "--annotations", ann, "--overrides", os.path.join(self.tmp, "none.csv"), "--index-budget", "9")
        notices = load(self.data)[0]
        indexed = [n["company_slug"] for n in notices["notices"] if n["indexable"]]
        # 9 - 7 fixed = 2 URLs = 1 company: the largest upcoming layoff, ahead of an annotated smaller one.
        self.assertEqual(indexed, ["sample-semiconductor"])
        fintech = next(n for n in notices["notices"] if n["company_slug"] == "example-fintech")
        self.assertEqual(fintech["layoffsfyi"]["url"], "https://layoffs.fyi/")

    def test_fixture_and_real_data_never_mix(self):
        self.day1("--fixture")
        self.assertTrue(load(self.data)[0]["meta"]["fixture"])
        code, _ = self.day2()  # real run over fixture data: starts from scratch
        notices, _, changes = load(self.data)
        self.assertFalse(notices["meta"]["fixture"])
        self.assertTrue(all(c["kind"] == "added" for c in changes["changes"]))
        with open(os.path.join(self.data, "revisions.csv")) as f:
            self.assertTrue(all(r["run_date"] == "2026-11-28" for r in csv.DictReader(f)))

    def test_nothing_usable_writes_nothing(self):
        empty = os.path.join(self.tmp, "empty")
        os.makedirs(empty)
        code, _ = run(self.data, self.work, "2026-11-20", "--skip-feed", "--scraper-dir", empty, *self.no_files)
        self.assertEqual(code, 1)
        self.assertFalse(os.path.exists(os.path.join(self.data, "notices.json")))


if __name__ == "__main__":
    unittest.main()
