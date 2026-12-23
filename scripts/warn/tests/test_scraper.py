import os
import subprocess
import tempfile
import unittest

from warnlib.scraper import collect_existing, map_columns, parse_scraper_csv, run_scraper

HERE = os.path.dirname(os.path.abspath(__file__))
DAY1 = os.path.join(HERE, "fixtures", "scraper_day1")


class MapColumnsTest(unittest.TestCase):
    def test_california_header_from_the_scraper_source(self):
        header = ["notice_date", "effective_date", "received_date", "company", "city", "num_employees", "layoff_or_closure", "county", "address", "source_file"]
        m = map_columns("CA", header)
        self.assertEqual(
            (m["company"], m["employees"], m["notice_date"], m["effective_date"], m["notice_type"], m["site_address"], m["received_date"]),
            ("company", "num_employees", "notice_date", "effective_date", "layoff_or_closure", "address", "received_date"),
        )
        self.assertNotIn("location", m)  # part of a notice's identity: an address there would change its id

    def test_texas_and_new_jersey(self):
        tx = map_columns("TX", ["NOTICE_DATE", "JOB_SITE_NAME", "COUNTY_NAME", "WDA_NAME", "TOTAL_LAYOFF_NUMBER", "LayOff_Date", "WFDD_RECEIVED_DATE", "CITY_NAME"])
        self.assertEqual((tx["company"], tx["employees"], tx["effective_date"], tx["city"]), ("JOB_SITE_NAME", "TOTAL_LAYOFF_NUMBER", "LayOff_Date", "CITY_NAME"))
        nj = map_columns("NJ", ["Company", "City", "Month Posted", "Effective Date", "Workforce Affected"])
        self.assertEqual((nj["notice_month"], nj["employees"]), ("Month Posted", "Workforce Affected"))
        self.assertNotIn("notice_date", nj)

    def test_generic_synonyms_for_unknown_layouts(self):
        m = map_columns("WA", ["Company", "Location", "Layoff Start Date", "# of Workers", "Type of Layoff", "Received Date"])
        self.assertEqual((m["employees"], m["notice_date"], m["effective_date"], m["notice_type"]), ("# of Workers", "Received Date", "Layoff Start Date", "Type of Layoff"))


class CapturedFilesTest(unittest.TestCase):
    """Rows copied from the states' own files on 2026-12-22."""

    def rows(self, state):
        rows, info = parse_scraper_csv(state, os.path.join(HERE, "fixtures", "captured", "%s.csv" % state.lower()))
        self.assertNotIn("problem", info)
        return rows, info

    def test_new_york_trailing_spaces_and_repeated_header(self):
        rows, info = self.rows("NY")
        self.assertEqual(info["mapping"]["employees"], "Number of Affected Workers ")
        self.assertEqual(sum(r.employees for r in rows if r.company_as_filed == "Morgan Stanley"), 274)
        r = next(r for r in rows if r.company_as_filed == "AdoreMe, LLC")
        self.assertEqual((r.notice_date, r.effective_date, r.employees, r.county, r.closure), ("2026-12-03", "2027-03-06", 57, "New York", True))
        self.assertIn("401 Broadway", r.site_address)

    def test_new_york_rescission_is_not_a_closure_or_part_of_the_name(self):
        r = next(r for r in self.rows("NY")[0] if r.company_as_filed.startswith("Catholic"))
        self.assertEqual((r.company_as_filed, r.employees, r.closure), ("Catholic Guardian Services", 0, False))

    def test_repeated_counts_that_disagree_are_dropped_not_picked(self):
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as f:
            f.write("Business Legal Name,Date of WARN Notice ,Number of Affected Workers ,Number of Affected Workers \nA,2026-11-01,5,5\nB,2026-11-01,5,50\n")
        self.addCleanup(os.remove, f.name)
        rows, info = parse_scraper_csv("NY", f.name)
        self.assertEqual([r.employees for r in rows], [5, None])
        self.assertEqual(info["conflicting_counts"], 1)

    def test_illinois_counts_and_dates(self):
        rows, info = self.rows("IL")
        by = {r.company_as_filed: r for r in rows}
        claires = by["Claire's - Hoffman Estates"]
        self.assertEqual((claires.employees, claires.notice_date), (46, "2025-08-05"))  # 433 is the headcount
        self.assertEqual((by["Compass Group"].employees, by["Compass Group"].dba), (192, "TouchPoint Support Services, LLC at Resurrection"))  # revised from 24
        self.assertTrue(by["Momence Packing Co."].closure)
        self.assertTrue(all(r.employees for r in rows))  # "Revised Layoff" 0 falls back to the expected number
        # "Impact Date" is a Trade petition date, not a layoff date.
        self.assertNotIn("effective_date", info["mapping"])
        self.assertTrue(all(r.effective_date is None for r in rows))


class ParseScraperCsvTest(unittest.TestCase):
    def test_every_fixture_state_parses(self):
        expected = {"CA": 4, "NY": 1, "TX": 3, "WA": 2, "NJ": 2, "IL": 2}
        for st, n in expected.items():
            with self.subTest(state=st):
                rows, info = parse_scraper_csv(st, os.path.join(DAY1, "%s.csv" % st.lower()))
                self.assertNotIn("problem", info)
                self.assertEqual(len(rows), n)
                self.assertTrue(all(r.origin == "state-direct" and r.state == st for r in rows))

    def test_values(self):
        rows, _ = parse_scraper_csv("NJ", os.path.join(DAY1, "nj.csv"))
        demo = next(r for r in rows if r.company_as_filed.startswith("Demo"))
        self.assertEqual((demo.notice_date, demo.notice_precision, demo.effective_date, demo.employees), ("2026-11-01", "month", "2027-02-15", 75))
        rows, _ = parse_scraper_csv("TX", os.path.join(DAY1, "tx.csv"))
        devices = next(r for r in rows if r.company_as_filed.startswith("Demo Devices"))
        self.assertIsNone(devices.effective_date)  # "TBD"
        self.assertEqual(devices.city, "Plano")  # ALL CAPS title-cased
        rows, _ = parse_scraper_csv("CA", os.path.join(DAY1, "ca.csv"))
        semi = next(r for r in rows if r.company_as_filed.startswith("Sample Semiconductor"))
        self.assertTrue(semi.closure)

    def test_unrecognized_columns_are_reported_not_guessed(self):
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as f:
            f.write("Region,Count,Reason\nNYC,12,Economic\n")
        self.addCleanup(os.remove, f.name)
        rows, info = parse_scraper_csv("NY", f.name)
        self.assertEqual(rows, [])
        self.assertIn("unrecognized columns", info["problem"])


class RunScraperTest(unittest.TestCase):
    def test_not_installed(self):
        result = run_scraper(["CA"], "out", "cache", which=lambda _: None)
        self.assertEqual(result["CA"]["status"], "not-installed")

    def test_runs_each_state_separately_and_reports_failures(self):
        with tempfile.TemporaryDirectory() as tmp:
            calls = []

            def runner(cmd, **kwargs):
                calls.append(cmd)
                st = cmd[1]
                if st == "NY":
                    return subprocess.CompletedProcess(cmd, 1, "", "HTTPError: 403 Forbidden")
                with open(os.path.join(tmp, "out", "%s.csv" % st.lower()), "w") as f:
                    f.write("company,notice_date\nX,2026-11-01\n")
                return subprocess.CompletedProcess(cmd, 0, "", "")

            result = run_scraper(["CA", "NY"], os.path.join(tmp, "out"), os.path.join(tmp, "cache"), runner=runner, which=lambda _: "/usr/bin/warn-scraper")
            self.assertEqual([c[1] for c in calls], ["CA", "NY"])
            self.assertEqual(calls[0][2:], ["--data-dir", os.path.join(tmp, "out"), "--cache-dir", os.path.join(tmp, "cache")])
            self.assertEqual(result["CA"]["status"], "ok")
            self.assertEqual(result["NY"]["status"], "failed")
            self.assertIn("403", result["NY"]["reason"])

    def test_timeout(self):
        def runner(cmd, **kwargs):
            raise subprocess.TimeoutExpired(cmd, 1)

        with tempfile.TemporaryDirectory() as tmp:
            result = run_scraper(["TX"], tmp, tmp, timeout=1, runner=runner, which=lambda _: "/x/warn-scraper")
        self.assertEqual(result["TX"]["status"], "failed")

    def test_collect_existing(self):
        result = collect_existing(["CA", "IL"], DAY1)
        self.assertEqual(result["CA"]["status"], "ok")
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(collect_existing(["CA"], tmp)["CA"]["status"], "missing")


if __name__ == "__main__":
    unittest.main()
