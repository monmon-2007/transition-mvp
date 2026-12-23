"""California and Texas read directly: fetching, refusals, parsing and hand-downloaded files."""

import datetime as dt
import importlib.util
import os
import shutil
import tempfile
import unittest

from warnlib import config, direct
from warnlib.fold import build_notice, dedupe, fold
from warnlib.scraper import parse_scraper_csv

HERE = os.path.dirname(os.path.abspath(__file__))
CAPTURED = os.path.join(HERE, "fixtures", "captured")
PDF = "warn-report-for-7-1-25-to-6-30-26.pdf"
TODAY = dt.date(2026, 12, 22)
HAS_PARSERS = all(importlib.util.find_spec(m) for m in ("openpyxl", "pdfplumber"))
needs_parsers = unittest.skipUnless(HAS_PARSERS, "needs openpyxl and pdfplumber (requirements.txt)")

# Captured from EDD's 2025-26 report: AbbVie's three sites, then the monthly summary's width.
CA_HEADER = ["Notice Date", "Received Date", "Effective Date", "Company", "County", "No. Of\nEmployees", "Layoff/Closure\nType", "Address"]
ABBVIE = [
    ["11/10/2025", "11/13/2025", "01/09/2026", "AbbVie", "Alameda County", "48", "Closure Permanent", "5996 Gleason Drive Dublin CA 94568"],
    ["11/10/2025", "11/13/2025", "01/09/2026", "AbbVie", "Alameda County", "9", "Closure Permanent", "7041 Las Positas Road Livermore CA 94551"],
    ["11/10/2025", "11/13/2025", "01/09/2026", "AbbVie", "Alameda County", "2", "Closure Permanent", "4410 Rosewood Drive Pleasonton CA 94588"],
]
SUMMARY = ["June 2026", "138", "4,809", "103", "0", "0", "33", "2", "0"]


def tx_book(path, rows, header=None):
    from openpyxl import Workbook

    book = Workbook()
    for row in [(header or direct.TX_COLUMNS) + [None, None]] + rows + [[None] * 10]:
        book.active.append(row)
    book.save(path)


TX_ROW = [dt.datetime(2026, 12, 9), "Noble Drilling (U.S.) LLC -Noble\nStanley Lafosse", "Harris", "Gulf Coast WDA", 170, dt.datetime(2027, 2, 7), dt.datetime(2026, 12, 9), "Houston"]


class FetchTest(unittest.TestCase):
    def test_a_refusal_is_reported_and_not_retried(self):
        calls = []

        def get(url):
            calls.append(url)
            return 403, b"<title>Just a moment...</title>"

        result = direct.run_direct(["TX"], "out", "cache", TODAY, get=get, sleep=lambda s: None)["TX"]
        self.assertEqual(result["status"], "failed")
        self.assertIn("HTTP 403", result["reason"])
        self.assertIn("refused this machine", result["reason"])
        self.assertEqual(calls, [config.STATES["TX"]["warn_url"]])

    def test_a_challenge_page_served_as_200_is_not_called_a_layout_change(self):
        with self.assertRaisesRegex(direct.SourceError, "bot-protection"):
            direct.download("TX", "unused", TODAY, lambda u: (200, b"<html>Just a moment...</html>"), lambda s: None)
        with self.assertRaisesRegex(direct.SourceError, "layout may have changed"):
            direct.download("TX", "unused", TODAY, lambda u: (200, b"<html>WARN notices</html>"), lambda s: None)

    def test_a_server_error_is_retried_once(self):
        answers = [(502, b""), (200, b"ok")]
        self.assertEqual(direct.fetch("https://x.test/", lambda u: answers.pop(0), lambda s: None), b"ok")
        answers = [(502, b""), (502, b"")]
        with self.assertRaisesRegex(direct.SourceError, "HTTP 502"):
            direct.fetch("https://x.test/", lambda u: answers.pop(0), lambda s: None)

    def test_only_files_inside_the_window_from_the_states_own_host(self):
        base = config.STATES["CA"]["warn_url"]
        page = b"""<a href="/siteassets/warn/warn_report1.xlsx">now</a> <a href="/siteassets/warn/%s">25-26</a>
            <a href="/siteassets/warn/warn-report-for-7-1-2024-to-06-30-2025.pdf">24-25</a>
            <a href="/siteassets/warn/warn-report-for-7-1-2023-to-06-30-2024.pdf">too old</a>
            <a href="/siteassets/warn/warnreportfor7-1-2014to06-30-2015.pdf">too old</a>
            <a href="https://elsewhere.test/warn_report1.xlsx">other host</a>""" % PDF.encode()
        links = direct.find_links(page, base, direct.SOURCES["CA"]["links"])
        self.assertEqual(len(links), 5)
        names = [os.path.basename(u) for u in links if direct.wanted_ca(u, TODAY)]
        self.assertEqual(names, ["warn_report1.xlsx", PDF, "warn-report-for-7-1-2024-to-06-30-2025.pdf"])
        self.assertEqual(direct.covers_from("CA", names, TODAY), "2024-07-01")
        tx = "https://www.twc.texas.gov/sites/default/files/oei/docs/warn-act-listings-%d-twc.xlsx"
        self.assertEqual([y for y in range(2020, 2027) if direct.wanted_tx(tx % y, TODAY)], [2024, 2025, 2026])


class ParseTest(unittest.TestCase):
    def test_california_tables_keep_the_address_and_skip_the_summary(self):
        rows, columns = direct.ca_rows_from_table([CA_HEADER] + ABBVIE[:1], None)
        more, _ = direct.ca_rows_from_table(ABBVIE[1:] + [SUMMARY], columns)  # later pages have no header
        self.assertEqual([r["address"] for r in rows + more], [r[7] for r in ABBVIE])
        self.assertEqual([r["num_employees"] for r in rows + more], ["48", "9", "2"])

    @needs_parsers
    def test_a_real_page_of_the_pdf_report(self):
        rows = direct.parse_ca_pdf(os.path.join(CAPTURED, PDF))
        self.assertGreater(len(rows), 50)
        self.assertEqual((rows[0]["company"], rows[0]["num_employees"], rows[0]["address"]), ("Republic National Distributing Company", "104", "30825 Wiegman Road Hayward CA 94544"))
        self.assertTrue(all(r["address"] and r["county"] and r["effective_date"] for r in rows))

    @needs_parsers
    def test_california_spreadsheet_uses_the_detailed_sheet(self):
        from openpyxl import Workbook

        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "warn_report1.xlsx")
            book = Workbook()
            book.active.title = "Index"
            sheet = book.create_sheet("Detailed WARN Report ")
            sheet.append(["WARN REPORT - 07/01/26 to 12/21/2026"])
            sheet.append(["County/Parish", "Notice\nDate", "Processed\nDate", "Effective \nDate", "Company", "Layoff/\nClosure", "No. Of\nEmployees", "Address", "Related Industry"])
            d = dt.datetime
            sheet.append(["Orange County", d(2026, 12, 2), d(2026, 12, 21), d(2027, 2, 2), "AbbVie Inc. - Dupont Drive", "Layoff Permanent", 69, "2525 Dupont Drive  Irvine CA 92612", "54 Professional"])
            book.save(path)
            (row,) = direct.parse_ca_xlsx(path)
        self.assertEqual((row["notice_date"], row["received_date"], row["effective_date"], row["num_employees"]), ("2026-12-02", "2026-12-21", "2027-02-02", "69"))

    @needs_parsers
    def test_texas_reads_by_header_name(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "warn-act-listings-2026-twc.xlsx")
            tx_book(path, [TX_ROW])
            (row,) = direct.parse_tx_xlsx(path)
            self.assertEqual((row["JOB_SITE_NAME"], row["TOTAL_LAYOFF_NUMBER"], row["LayOff_Date"]), ("Noble Drilling (U.S.) LLC -Noble Stanley Lafosse", "170", "2027-02-07"))
            tx_book(path, [TX_ROW], ["NOTICE_DATE", "EMPLOYER"] + direct.TX_COLUMNS[2:])
            with self.assertRaisesRegex(direct.SourceError, "JOB_SITE_NAME"):
                direct.parse_tx_xlsx(path)

    @needs_parsers
    def test_a_web_page_saved_as_a_spreadsheet_fails_cleanly(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "warn-act-listings-2026-twc.xlsx")
            with open(path, "w") as f:
                f.write("<html>Just a moment...</html>")
            with self.assertRaisesRegex(direct.SourceError, "could not be read"):
                direct.parse_files("TX", [path])


@needs_parsers
class ManualFilesTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp)
        folder = os.path.join(self.tmp, "manual", "TX", "2026-12-20")
        os.makedirs(folder)
        tx_book(os.path.join(folder, "warn-act-listings-2026-twc.xlsx"), [TX_ROW])

    def go(self, last=None, today=TODAY):
        return direct.run_direct(
            ["TX"], os.path.join(self.tmp, "out"), os.path.join(self.tmp, "cache"), today, {"TX": last}, os.path.join(self.tmp, "manual"), get=lambda u: (403, b""), sleep=lambda s: None
        )["TX"]

    def test_used_when_the_site_refuses_and_dated_by_download_day(self):
        result = self.go()
        self.assertEqual((result["status"], result["as_of"], result["covers_from"]), ("ok", "2026-12-20", "2026-01-01"))
        self.assertIn("403", result["live_error"])
        rows, info = parse_scraper_csv("TX", result["path"])
        self.assertEqual((len(rows), rows[0].employees, rows[0].effective_date), (1, 170, "2027-02-07"))

    def test_ignored_once_read_or_when_older_than_the_last_success_or_in_the_future(self):
        self.assertEqual(self.go(last="2026-12-20")["status"], "failed")
        self.assertEqual(self.go(last="2026-12-21")["status"], "failed")
        self.assertEqual(self.go(today=dt.date(2026, 12, 19))["status"], "failed")


class AbbVieTest(unittest.TestCase):
    def test_three_sites_on_one_notice_add_up(self):
        rows, _ = direct.ca_rows_from_table([CA_HEADER] + ABBVIE, None)
        with tempfile.TemporaryDirectory() as tmp:
            raws, _ = parse_scraper_csv("CA", direct._write_csv("CA", (rows, direct.CA_COLUMNS), tmp))
        (cluster,) = fold(dedupe(raws))
        n = build_notice(cluster)
        self.assertEqual((n["employees_affected"], n["employees_max"]), (59, 59))
        self.assertEqual({f["relation"] for f in n["filings"]}, {"original", "additional-site"})
        self.assertEqual({f["site_address"] for f in n["filings"]}, {r[7] for r in ABBVIE})
        self.assertIsNone(n["location_as_filed"])


if __name__ == "__main__":
    unittest.main()
