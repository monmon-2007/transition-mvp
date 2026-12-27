import datetime as dt
import os
import tempfile
import unittest

from warnlib.fold import build_notice, dedupe, fold, in_window, prefer_state_direct
from warnlib.gates import apply_annotations, apply_gates, gate_reasons, load_annotations, load_overrides
from warnlib.records import RawNotice, is_closure, parse_employees

TODAY = dt.date(2026, 11, 28)


def raw(company="Example Robotics Corp", state="CA", origin="state-direct", city="San Jose", notice="2026-11-02", effective="2027-01-15", employees=120, kind="Layoff", site=None, received=None):
    return RawNotice(
        state=state, company_as_filed=company, origin=origin, city=city, location_as_filed=city, notice_date=notice,
        notice_precision="day" if notice else None, effective_date=effective, employees=employees, notice_type=kind,
        site_address=site, received_date=received,
    )


def notice(**kw):
    base = {
        "notice_id": kw.pop("notice_id", "n1"),
        "state": "CA",
        "company_slug": "example-robotics",
        "url_key": "ca-2027-01-15",
        "employees_max": 120,
        "closure": False,
        "notice_date": "2026-11-02",
        "effective_date": "2027-01-15",
        "status": "current",
        "indexed_since": None,
        "tech": False,
    }
    base.update(kw)
    return base


class RecordsTest(unittest.TestCase):
    def test_employees(self):
        for text, n in (("120", 120), ("120.0", 120), ("1,200", 1200), ("Approximately 75", 75), ("TBD", None), ("", None), (None, None), (64.0, 64)):
            with self.subTest(text=text):
                self.assertEqual(parse_employees(text), n)

    def test_closure(self):
        self.assertTrue(is_closure("Closure Permanent"))
        self.assertTrue(is_closure("Plant Closing"))
        self.assertFalse(is_closure("Layoff Permanent"))
        self.assertFalse(is_closure("Not a closure"))
        self.assertFalse(is_closure(None))


class FoldTest(unittest.TestCase):
    def test_dedupe_exact_repeats(self):
        self.assertEqual(len(dedupe([raw(), raw(), raw(employees=121)])), 2)

    def test_state_direct_rows_replace_matching_feed_rows(self):
        rows = [
            raw(),
            raw(company="EXAMPLE ROBOTICS CORPORATION", origin="warn-feed"),  # same notice date
            raw(company="Example Robotics LLC", origin="warn-feed", notice=None),  # same effective date, other legal form
            raw(company="Sample Media Group Inc", state="NY", origin="warn-feed", city="Brooklyn"),
        ]
        kept, dropped = prefer_state_direct(rows)
        self.assertEqual(dropped, 2)
        self.assertEqual([r.company_as_filed for r in kept], ["Example Robotics Corp", "Sample Media Group Inc"])

    def test_amendments_within_30_days_fold_and_later_ones_dont(self):
        clusters = fold(
            [
                raw(notice="2026-11-02"),
                raw(notice="2026-12-02", effective="2027-02-01", employees=150, kind="Layoff (amended)"),  # 30 days: folds
                raw(notice="2026-12-03", effective="2027-03-01", employees=40),  # 31 days: new notice
                raw(city="Fresno", notice="2026-11-05"),  # other location: separate
            ]
        )
        sizes = sorted(len(c) for c in clusters)
        self.assertEqual(sizes, [1, 1, 2])

    def test_folded_notice_facts(self):
        n = build_notice([raw(), raw(notice="2026-11-24", effective="2027-02-01", employees=150, kind="Layoff Permanent (amended)")])
        self.assertEqual((n["notice_date"], n["effective_date"], n["employees_affected"], n["employees_max"]), ("2026-11-02", "2027-02-01", 150, 150))
        self.assertEqual(len(n["filings"]), 2)
        self.assertEqual(n["company_canonical"], "Example Robotics")
        self.assertEqual(n["source_name"], "California Employment Development Department")

    def test_additional_employee_amendment_keeps_the_original_count(self):
        n = build_notice([raw(employees=58), raw(notice="2026-11-10", employees=8, kind="Amendment - Additional Employees")])
        self.assertEqual((n["employees_affected"], n["employees_max"]), (58, 58))

    def counted(self, *rows):
        (cluster,) = fold(dedupe(list(rows)))
        n = build_notice(cluster)
        return n["employees_affected"], n["employees_max"], [f["relation"] for f in n["filings"]]

    def test_sites_add_up_even_with_equal_counts(self):
        got = self.counted(raw(employees=8, site="1 A St"), raw(employees=8, site="2 B St"), raw(employees=8, site="2 B Street"))
        self.assertEqual(got, (16, 16, ["original", "additional-site"]))

    def test_rows_of_one_notice_add_up_without_an_address(self):
        got = self.counted(raw(employees=134, effective="2027-01-15"), raw(employees=173, effective="2027-02-02"))
        self.assertEqual(got, (307, 307, ["original", "additional-round"]))

    def test_a_later_round_adds_to_the_first(self):
        # Microsoft, Redmond: 1,985 in May 2025, then 305 more with their own date.
        got = self.counted(raw(notice="2025-05-13", effective="2025-07-12", employees=1985), raw(notice="2025-06-02", effective="2025-08-01", employees=305))
        self.assertEqual(got, (2290, 2290, ["original", "additional-round"]))

    def test_a_later_count_for_the_same_site_and_date_replaces_the_first(self):
        got = self.counted(raw(employees=715, site="7301 District Boulevard"), raw(notice="2026-11-03", employees=380, site="7301 District Blvd"))
        self.assertEqual(got, (380, 715, ["original", "amendment"]))
        # Same notice date, logged again later by the state.
        got = self.counted(raw(employees=111, site="1 A St", received="2026-11-03"), raw(employees=132, site="1 A St", received="2026-12-10"))
        self.assertEqual(got, (132, 132, ["original", "amendment"]))

    def test_a_postponement_keeps_the_count_and_a_closure_isnt_an_amended_layoff(self):
        self.assertEqual(self.counted(raw(employees=31), raw(notice="2026-11-20", effective="2027-02-15", employees=31))[0], 31)
        self.assertEqual(self.counted(raw(employees=401, kind="Closure"), raw(notice="2026-11-04", employees=2198, kind="Layoff"))[0], 2599)

    def test_an_amendment_changes_only_its_own_site(self):
        got = self.counted(raw(employees=50, site="1 A St"), raw(employees=20, site="2 B St"), raw(notice="2026-11-10", employees=30, site="2 B St"))
        self.assertEqual(got, (80, 80, ["original", "additional-site", "amendment"]))

    def test_notice_id_is_stable_and_depends_on_the_original_filing(self):
        a = build_notice([raw()])
        b = build_notice([raw(), raw(notice="2026-11-24", employees=150)])
        self.assertEqual(a["notice_id"], b["notice_id"])
        self.assertNotEqual(a["notice_id"], build_notice([raw(city="Fresno")])["notice_id"])

    def test_window(self):
        self.assertTrue(in_window({"notice_date": "2025-01-01", "effective_date": "2025-03-01"}, TODAY))
        self.assertFalse(in_window({"notice_date": "2024-01-01", "effective_date": "2024-02-01"}, TODAY))
        self.assertFalse(in_window({"notice_date": None, "effective_date": None}, TODAY))


class GatesTest(unittest.TestCase):
    def test_gate_reasons(self):
        self.assertEqual(gate_reasons(notice(), TODAY), [])
        self.assertIn("under-50-and-not-closure", gate_reasons(notice(employees_max=49), TODAY))
        self.assertEqual(gate_reasons(notice(employees_max=12, closure=True), TODAY), [])
        self.assertIn("no-effective-date", gate_reasons(notice(effective_date=None), TODAY))
        self.assertIn("no-notice-date", gate_reasons(notice(notice_date=None), TODAY))
        self.assertIn("no-longer-listed", gate_reasons(notice(status="no-longer-listed"), TODAY))
        self.assertIn("state-not-covered", gate_reasons(notice(state="OR"), TODAY))

    def test_18_month_boundary(self):
        # 28 Nov 2026 minus 18 months = 28 May 2025.
        self.assertEqual(gate_reasons(notice(notice_date="2025-05-28"), TODAY), [])
        self.assertIn("notice-older-than-18-months", gate_reasons(notice(notice_date="2025-05-27"), TODAY))

    def test_budget_counts_company_pages_and_keeps_indexed_pages_first(self):
        # All already took effect, so nothing here is an upcoming layoff.
        past = "2026-11-20"
        old = notice(notice_id="old", company_slug="a", notice_date="2026-01-10", effective_date=past, indexed_since="2026-02-01")
        newer = [notice(notice_id="n%d" % i, company_slug="c%d" % i, notice_date="2026-11-%02d" % (i + 1), effective_date=past) for i in range(5)]
        notices = [old] + newer
        # Budget 7 = 1 fixed + 6: the already-indexed page (2 URLs) and two more companies (2 each).
        counts = apply_gates(notices, TODAY, budget=7, fixed_urls=1)
        self.assertTrue(old["indexable"])
        self.assertEqual(counts["indexable_notices"], 3)
        self.assertEqual(sorted(n["notice_id"] for n in notices if n["indexable"]), ["n3", "n4", "old"])  # newest first
        self.assertEqual(newer[0]["not_indexable_reasons"], ["over-index-budget"])
        self.assertIsNone(newer[0]["indexed_since"])
        self.assertEqual(newer[4]["indexed_since"], TODAY.isoformat())
        self.assertEqual(old["indexed_since"], "2026-02-01")

    def test_upcoming_layoffs_come_first_largest_first(self):
        kept = notice(notice_id="kept", company_slug="k", effective_date="2026-11-27", indexed_since="2026-10-01")
        small = notice(notice_id="small", company_slug="s", employees_max=60, notice_date="2026-11-25")
        big = notice(notice_id="big", company_slug="b", employees_max=835, notice_date="2026-10-01")
        notices = [kept, small, big]
        apply_gates(notices, TODAY, budget=3, fixed_urls=1)
        self.assertEqual([n["notice_id"] for n in notices if n["indexable"]], ["big"])
        apply_gates(notices, TODAY, budget=5, fixed_urls=1)
        self.assertEqual([n["notice_id"] for n in notices if n["indexable"]], ["small", "big"])
        self.assertIsNone(kept["indexed_since"])

    def test_the_layoff_furthest_in_the_past_drops_out_first(self):
        # Filed earlier, but it took effect a week ago: its deadlines are still running.
        recent = notice(notice_id="recent", company_slug="r", notice_date="2026-09-01", effective_date="2026-11-21", indexed_since="2026-10-01")
        older = notice(notice_id="older", company_slug="o", notice_date="2026-10-01", effective_date="2026-10-02", indexed_since="2026-10-01")
        apply_gates([older, recent], TODAY, budget=3, fixed_urls=1)
        self.assertEqual((recent["indexable"], older["indexable"]), (True, False))

    def test_a_layoff_is_upcoming_through_its_effective_date(self):
        today = notice(notice_id="today", company_slug="t", effective_date=TODAY.isoformat())
        kept = notice(notice_id="kept", company_slug="k", effective_date="2026-11-27", indexed_since="2026-10-01")
        apply_gates([kept, today], TODAY, budget=3, fixed_urls=1)
        self.assertEqual((today["indexable"], kept["indexable"]), (True, False))

    def test_closed_states_use_only_what_open_states_leave(self):
        closed = notice(notice_id="ny", state="NY", company_slug="n", employees_max=900)
        opened = notice(notice_id="wa", state="WA", company_slug="w", effective_date="2026-01-10", notice_date="2025-12-01")
        apply_gates([closed, opened], TODAY, budget=3, fixed_urls=1)
        self.assertEqual((closed["indexable"], opened["indexable"]), (False, True))
        self.assertEqual(closed["not_indexable_reasons"], ["over-index-budget"])

    def test_second_notice_of_an_indexed_company_costs_one_url(self):
        notices = [notice(notice_id="a1", company_slug="a"), notice(notice_id="a2", company_slug="a", url_key="ca-2027-02-01")]
        apply_gates(notices, TODAY, budget=4, fixed_urls=1)
        self.assertTrue(all(n["indexable"] for n in notices))

    def test_annotated_companies_come_first(self):
        notices = [notice(notice_id="plain", company_slug="p", notice_date="2026-11-20"), notice(notice_id="tech", company_slug="t", notice_date="2026-10-01", tech=True)]
        apply_gates(notices, TODAY, budget=3, fixed_urls=1)
        self.assertEqual([n["notice_id"] for n in notices if n["indexable"]], ["tech"])

    def test_overrides_and_annotations_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            ov = os.path.join(tmp, "o.csv")
            with open(ov, "w") as f:
                f.write("url_path,action,reason,date\n/layoffs/example-robotics/ca-2027-01-15,noindex,no impressions after 90 days,2027-03-01\n/layoffs/x,index,ignored,\n")
            overrides = load_overrides(ov)
            self.assertEqual(list(overrides), ["/layoffs/example-robotics/ca-2027-01-15"])
            self.assertTrue(gate_reasons(notice(), TODAY, overrides)[0].startswith("override"))

            ann = os.path.join(tmp, "a.csv")
            with open(ann, "w") as f:
                f.write("company_slug,industry,layoffsfyi_url,note,checked_on\nexample-robotics,Hardware,https://layoffs.fyi/,,2026-11-28\n")
            notices = [notice(), notice(notice_id="n2", company_slug="other")]
            apply_annotations(notices, load_annotations(ann))
            self.assertEqual([n["tech"] for n in notices], [True, False])

            with open(ann, "w") as f:
                f.write("company_slug,industry,layoffsfyi_url,note,checked_on\nx,Tech,https://www.warntracker.com/x,,\n")
            with self.assertRaises(ValueError):
                load_annotations(ann)


if __name__ == "__main__":
    unittest.main()
