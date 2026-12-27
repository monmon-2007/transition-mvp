"""Notices moving between runs: one-year lists, and sites that join a larger notice."""

import datetime as dt
import unittest

from warnlib.fold import build_notice, dedupe, fold
from warnlib.merge import merge
from warnlib.records import RawNotice

DAY1, DAY2 = dt.date(2026, 12, 22), dt.date(2026, 12, 23)
CA, NY = "state-direct:CA", "state-direct:NY"


def raw(employees, county="Orange County", notice="2026-11-02", effective="2027-01-15", state="CA", **kw):
    return RawNotice(state=state, company_as_filed="Example Stores Inc", origin="state-direct", county=county, employees=employees, notice_date=notice, notice_precision="day", effective_date=effective, notice_type="Closure", **kw)


def notices(*rows):
    return [build_notice(c) for c in fold(dedupe(list(rows)))]


class MergeTest(unittest.TestCase):
    def test_sites_that_had_their_own_pages_redirect_to_the_combined_notice(self):
        old = merge(notices(raw(48, location_as_filed="1 A St"), raw(9, location_as_filed="2 B St")), [], DAY1, {CA}).notices
        self.assertEqual(len(old), 2)
        result = merge(notices(raw(48, site_address="1 A St"), raw(9, site_address="2 B St")), old, DAY2, {CA})
        (n,) = result.notices
        self.assertEqual((n["employees_affected"], n["status"]), (57, "current"))
        self.assertEqual({n["url_key"], *n["url_aliases"]}, {o["url_key"] for o in old})
        self.assertEqual(set(n["previous_ids"]), {o["notice_id"] for o in old})
        self.assertNotIn("no-longer-listed", {c["kind"] for c in result.changes})
        again = merge(notices(raw(48, site_address="1 A St"), raw(9, site_address="2 B St")), result.notices, dt.date(2026, 12, 24), {CA})
        self.assertEqual((again.changes, again.revisions), ([], []))
        # The site finds a notice's earlier history by its previous ids, so later runs keep them.
        self.assertEqual(again.notices[0]["previous_ids"], n["previous_ids"])

    def test_previous_ids_never_include_the_notices_own_id(self):
        (old,) = merge(notices(raw(48)), [], DAY1, {CA}).notices
        old["previous_ids"] = ["earlier", old["notice_id"]]
        (new,) = merge(notices(raw(48)), [old], DAY2, {CA}).notices
        self.assertEqual(new["previous_ids"], ["earlier"])

    def test_a_chains_stores_in_other_counties_do_not_swap_pages(self):
        old = merge(notices(raw(8, "Kern County", location_as_filed="1 A St"), raw(8, "Yolo County", location_as_filed="2 B St")), [], DAY1, {CA}).notices
        new = merge(notices(raw(8, "Yolo County", site_address="2 B St"), raw(8, "Kern County", site_address="1 A St")), old, DAY2, {CA}).notices
        self.assertEqual({n["county"]: n["url_key"] for n in new}, {o["county"]: o["url_key"] for o in old})

    def test_notices_older_than_the_list_are_not_withdrawn(self):
        old = merge(notices(raw(60, state="NY", notice="2026-12-01"), raw(70, state="NY", county="Kings", notice="2027-01-04")), [], DAY1, {NY}).notices
        got = merge([], old, DAY2, {NY}, covers_from={NY: "2027"}).notices
        self.assertEqual({n["notice_date"]: n["status"] for n in got}, {"2026-12-01": "current", "2027-01-04": "no-longer-listed"})


if __name__ == "__main__":
    unittest.main()
