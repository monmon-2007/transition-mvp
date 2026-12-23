import datetime as dt
import os
import tempfile
import unittest

from warnlib.health import alerts, load_known_outages, track_failures

KEY = "state-direct:TX"


def day(n):
    return dt.date(2026, 12, n)


class HealthTest(unittest.TestCase):
    def step(self, prev, today, **meta):
        sources = {KEY: dict(meta)}
        track_failures(sources, prev, "2026-12-01", today)
        return sources

    def test_alerts_on_the_third_day_and_clears_on_success(self):
        s = self.step({KEY: {"status": "ok"}}, day(10), status="failed", reason="HTTP 403", last_success="2026-12-09")
        self.assertEqual((s[KEY]["failing_since"], alerts(s, {}, day(10))), ("2026-12-10", []))
        s = self.step(s, day(12), status="failed", reason="HTTP 403", last_success="2026-12-09")
        self.assertEqual(alerts(s, {}, day(12)), [])
        s = self.step(s, day(13), status="failed", reason="HTTP 403", last_success="2026-12-09")
        (line,) = alerts(s, {}, day(13))
        self.assertIn("3 days", line)
        self.assertIn("HTTP 403", line)
        s = self.step(s, day(14), status="ok", last_success="2026-12-14")
        self.assertNotIn("failing_since", s[KEY])

    def test_data_written_before_failures_were_tracked(self):
        s = self.step({KEY: {"status": "failed", "last_success": "2026-12-08"}}, day(23), status="failed", last_success="2026-12-08")
        self.assertEqual(s[KEY]["failing_since"], "2026-12-08")
        s = self.step({KEY: {"status": "failed", "last_success": None}}, day(23), status="failed", last_success=None)
        self.assertEqual(s[KEY]["failing_since"], "2026-12-01")
        self.assertIn("never", alerts(s, {}, day(23))[0])

    def test_partial_results_and_old_manual_files_count_as_failing_but_skipped_doesnt(self):
        s = self.step({}, day(10), status="ok", suspicious="returned 5 rows, down from 900", last_success="2026-12-10")
        self.assertEqual(s[KEY]["failing_since"], "2026-12-10")
        s = self.step({}, day(10), status="ok", last_success="2026-12-06", live_error="HTTP 403")
        self.assertIn("HTTP 403", alerts(s, {}, day(10))[0])
        s = self.step({}, day(10), status="skipped")
        self.assertEqual(alerts(s, {}, day(30)), [])

    def test_known_outages_expire_and_need_a_date(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "k.csv")
            with open(path, "w") as f:
                f.write("source,until,reason\n%s,2026-12-20,asked TWC\nwarn-feed,,no date\n" % KEY)
            known, problems = load_known_outages(path, day(20))
            self.assertEqual((list(known), len(problems)), ([KEY], 1))
            s = {KEY: {"status": "failed", "failing_since": "2026-12-01"}}
            self.assertEqual(alerts(s, known, day(20)), [])
            self.assertIn("asked TWC", s[KEY]["known_outage"])
            self.assertEqual(len(alerts(s, load_known_outages(path, day(21))[0], day(21))), 1)


if __name__ == "__main__":
    unittest.main()
