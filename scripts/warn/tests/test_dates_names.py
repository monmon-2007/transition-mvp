import datetime as dt
import unittest

from warnlib.dates import add_months, parse_date, parse_month, parse_timestamp_date
from warnlib.names import (
    assign_slug,
    canonical_name,
    company_key,
    display_place,
    location_key,
    match_key,
    slug_base,
    split_dba,
)


class ParseDateTest(unittest.TestCase):
    def test_formats(self):
        cases = {
            "2026-11-02": "2026-11-02",
            "2026-11-02 00:00:00": "2026-11-02",
            "2026-11-02T00:00:00Z": "2026-11-02",
            "11/02/2026": "2026-11-02",
            "11/2/26": "2026-11-02",
            "11-02-2026": "2026-11-02",
            "November 2, 2026": "2026-11-02",
            "Nov 2 2026": "2026-11-02",
            "2 November 2026": "2026-11-02",
            "2-Nov-26": "2026-11-02",
            "03/01/2027 - 03/15/2027": "2027-03-01",
            "Beginning 3/1/2027": "2027-03-01",
            "46328": "2026-11-02",  # Excel serial
            "46328.0": "2026-11-02",
        }
        for text, expected in cases.items():
            with self.subTest(text=text):
                self.assertEqual(parse_date(text), (expected, "day"))

    def test_month_only(self):
        for text in ("November 2026", "Nov-26", "11/2026", "2026-11", "Nov 2026"):
            with self.subTest(text=text):
                self.assertEqual(parse_date(text), ("2026-11-01", "month"))
                self.assertEqual(parse_month(text), ("2026-11-01", "month"))

    def test_rejects_junk_and_impossible_dates(self):
        for text in ("", None, "TBD", "n/a", "02/30/2026", "2026-02-30", "soon", "12345"):
            with self.subTest(text=text):
                self.assertEqual(parse_date(text), (None, None))

    def test_dates_and_datetimes(self):
        self.assertEqual(parse_date(dt.date(2027, 1, 5)), ("2027-01-05", "day"))
        self.assertEqual(parse_date(dt.datetime(2027, 1, 5, 9, 30)), ("2027-01-05", "day"))

    def test_add_months_clamps_to_month_end(self):
        self.assertEqual(add_months(dt.date(2027, 1, 31), 1), dt.date(2027, 2, 28))
        self.assertEqual(add_months(dt.date(2028, 1, 31), 1), dt.date(2028, 2, 29))
        self.assertEqual(add_months(dt.date(2026, 11, 30), 3), dt.date(2027, 2, 28))
        self.assertEqual(add_months(dt.date(2027, 5, 31), -18), dt.date(2025, 11, 30))
        self.assertEqual(add_months(dt.date(2028, 2, 29), 12), dt.date(2029, 2, 28))

    def test_timestamp(self):
        self.assertEqual(parse_timestamp_date("2026-09-24T04:57:03Z"), dt.date(2026, 9, 24))
        self.assertIsNone(parse_timestamp_date(None))


class NamesTest(unittest.TestCase):
    def test_identity_key_ignores_case_punctuation_and_spelling_of_the_form(self):
        self.assertEqual(company_key("Acme Corp."), company_key("ACME CORPORATION"))
        self.assertEqual(company_key("Meta Platforms, Inc."), company_key("Meta Platforms Inc"))
        self.assertEqual(company_key("Acme L.L.C."), company_key("Acme LLC"))
        self.assertEqual(company_key("The Example Group"), company_key("Example Group"))
        self.assertEqual(company_key("Café Cloud Inc"), company_key("Cafe Cloud Inc"))

    def test_identity_key_keeps_the_legal_form(self):
        self.assertNotEqual(company_key("ABC Inc"), company_key("ABC LLC"))
        self.assertEqual(match_key("ABC Inc"), match_key("ABC LLC"))

    def test_slug_drops_legal_form(self):
        self.assertEqual(slug_base("Acme Corp"), "acme")
        self.assertEqual(slug_base("Example Cloud Systems, Inc."), "example-cloud-systems")
        self.assertEqual(slug_base("AT&T Services, Inc."), "at-and-t-services")
        self.assertEqual(slug_base("Société Générale S.A."), "societe-generale")
        self.assertEqual(slug_base("J.P. Morgan Chase & Co."), "jp-morgan-chase")
        self.assertEqual(slug_base("Johnson & Johnson"), "johnson-and-johnson")
        self.assertEqual(slug_base("Acme Corp dba Acme Cloud"), "acme")
        self.assertTrue(len(slug_base("Very " * 30 + "Long Name Inc")) <= 60)
        self.assertEqual(slug_base("Inc"), "inc")

    def test_slug_collision_appends_state(self):
        self.assertEqual(assign_slug("acme", "TX", []), "acme")
        self.assertEqual(assign_slug("acme", "TX", ["acme"]), "acme-tx")
        self.assertEqual(assign_slug("acme", "TX", ["acme", "acme-tx"]), "acme-tx-2")

    def test_canonical_name(self):
        self.assertEqual(canonical_name("Example Cloud Systems, Inc."), "Example Cloud Systems")
        self.assertEqual(canonical_name("Acme Corp"), "Acme")
        self.assertEqual(canonical_name("Acme Co Inc"), "Acme")
        self.assertEqual(canonical_name("Inc"), "Inc")
        self.assertEqual(split_dba("Acme Corp d/b/a Acme Cloud"), ("Acme Corp", "Acme Cloud"))

    def test_places(self):
        self.assertEqual(location_key("SAN JOSE, CA"), location_key("San Jose"))
        self.assertEqual(location_key(None, "", "Cook"), "cook")
        self.assertEqual(display_place("SAN JOSE"), "San Jose")
        self.assertEqual(display_place("McAllen"), "McAllen")


if __name__ == "__main__":
    unittest.main()
