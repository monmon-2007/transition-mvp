import base64
import datetime as dt
import hashlib
import json
import os
import tempfile
import unittest

from warnlib import config
from warnlib.feed import check_license, fetch_feed, parse_feed_csv, text_is_cc_by_4
from warnlib.http import ForbiddenSource, assert_allowed

HERE = os.path.dirname(os.path.abspath(__file__))
FEED_CSV = os.path.join(HERE, "fixtures", "warn_feed_sample.csv")
TODAY = dt.date(2026, 11, 28)
CC_BY_TEXT = "Attribution 4.0 International\n\nCreative Commons Corporation ... https://creativecommons.org/licenses/by/4.0/"
with open(FEED_CSV, "rb") as _f:
    CSV_BYTES = _f.read()
ASSET_URL = "https://github.com/%s/releases/download/data-2026-11-27/warn_notices.csv" % config.FEED_REPO


def release(published="2026-11-27T04:57:03Z", digest=True, tag="data-2026-11-27"):
    asset = {"name": "warn_notices.csv", "browser_download_url": ASSET_URL}
    if digest:
        asset["digest"] = "sha256:" + hashlib.sha256(CSV_BYTES).hexdigest()
    return {"tag_name": tag, "published_at": published, "assets": [asset]}


def license_response(spdx="CC-BY-4.0", text=CC_BY_TEXT):
    return {"path": "LICENSE", "license": {"spdx_id": spdx}, "encoding": "base64", "content": base64.b64encode(text.encode()).decode()}


class FakeHttp:
    """Maps URL prefixes to (status, body); records every URL requested."""

    def __init__(self, routes):
        self.routes = routes
        self.calls = []

    def __call__(self, url, accept="*/*", timeout=120):
        self.calls.append(url)
        for prefix, (status, body) in self.routes.items():
            if url.startswith(prefix):
                if isinstance(body, (dict, list)):
                    body = json.dumps(body).encode()
                return status, body
        return 404, b"{}"

    def downloaded(self):
        return [u for u in self.calls if u.endswith(".csv")]


def routes(**overrides):
    base = {
        config.FEED_RELEASE_API: (200, release()),
        config.FEED_LICENSE_API: (200, license_response()),
        config.FEED_HF_API: (200, {"lastModified": "2026-11-27T00:19:15.000Z", "sha": "5c98e601843f08a1", "cardData": {"license": "cc-by-4.0"}}),
        ASSET_URL: (200, CSV_BYTES),
        config.FEED_HF_CSV: (200, CSV_BYTES),
    }
    base.update(overrides)
    return base


class FetchFeedTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def test_fresh_cc_by_release_downloads_and_verifies_the_hash(self):
        http = FakeHttp(routes())
        result = fetch_feed(self.tmp.name, TODAY, http=http)
        self.assertEqual(result.status, "ok")
        self.assertEqual((result.via, result.release_tag, result.age_days), ("github", "data-2026-11-27", 1))
        self.assertEqual(result.license_spdx, "CC-BY-4.0")
        self.assertEqual(result.license_sha256, hashlib.sha256(CC_BY_TEXT.encode()).hexdigest())
        with open(result.csv_path, "rb") as f:
            self.assertEqual(f.read(), CSV_BYTES)

    def test_stale_release_is_skipped_before_downloading(self):
        # The last rebuild the research saw was 25 Sep 2026.
        http = FakeHttp(routes(**{config.FEED_RELEASE_API: (200, release(published="2026-09-24T04:57:03Z"))}))
        result = fetch_feed(self.tmp.name, TODAY, http=http)
        self.assertEqual(result.status, "stale")
        self.assertIn("65 days old", result.reason)
        self.assertEqual(http.downloaded(), [])

    def test_changed_license_aborts_before_downloading(self):
        nc = "Attribution-NonCommercial 4.0 International ... creativecommons.org/licenses/by-nc/4.0/"
        http = FakeHttp(routes(**{config.FEED_LICENSE_API: (200, license_response("CC-BY-NC-4.0", nc))}))
        result = fetch_feed(self.tmp.name, TODAY, http=http)
        self.assertEqual(result.status, "license-check-failed")
        self.assertEqual(http.downloaded(), [])

    def test_code_license_on_repo_defers_to_dataset_card(self):
        http = FakeHttp(routes(**{config.FEED_LICENSE_API: (200, license_response("MIT", "MIT License ..."))}))
        self.assertEqual(fetch_feed(self.tmp.name, TODAY, http=http).status, "ok")

    def test_code_license_and_non_cc_card_fails(self):
        http = FakeHttp(
            routes(
                **{
                    config.FEED_LICENSE_API: (200, license_response("MIT", "MIT License ...")),
                    config.FEED_HF_API: (200, {"lastModified": "2026-11-27T00:00:00Z", "cardData": {"license": "other"}}),
                }
            )
        )
        self.assertEqual(fetch_feed(self.tmp.name, TODAY, http=http).status, "license-check-failed")

    def test_github_down_falls_back_to_hugging_face(self):
        http = FakeHttp(routes(**{config.FEED_RELEASE_API: (503, b"unavailable")}))
        result = fetch_feed(self.tmp.name, TODAY, http=http)
        self.assertEqual((result.status, result.via), ("ok", "huggingface"))
        self.assertEqual(result.license_source, "huggingface-card")

    def test_hash_mismatch_is_not_accepted_from_github(self):
        bad = release()
        bad["assets"][0]["digest"] = "sha256:" + "0" * 64
        http = FakeHttp(routes(**{config.FEED_RELEASE_API: (200, bad), config.FEED_HF_API: (500, b"")}))
        result = fetch_feed(self.tmp.name, TODAY, http=http)
        self.assertEqual(result.status, "failed")
        self.assertIn("sha256 mismatch", result.reason)

    def test_everything_down_fails_cleanly(self):
        http = FakeHttp({})
        result = fetch_feed(self.tmp.name, TODAY, http=http)
        self.assertEqual(result.status, "failed")

    def test_license_text_markers(self):
        self.assertTrue(text_is_cc_by_4(CC_BY_TEXT))
        self.assertFalse(text_is_cc_by_4("Attribution-NonCommercial 4.0 International"))
        ok, info = check_license(FakeHttp(routes()), "data-2026-11-27")
        self.assertTrue(ok)
        self.assertEqual(info["license_source"], "github")


class ParseFeedTest(unittest.TestCase):
    def test_keeps_only_our_states_and_parses_values(self):
        rows, counts = parse_feed_csv(FEED_CSV)
        self.assertEqual(counts, {"CA": 1, "NY": 1, "WA": 1})
        ny = next(r for r in rows if r.state == "NY")
        self.assertEqual((ny.employees, ny.notice_date, ny.effective_date), (85, "2026-10-28", "2027-01-04"))
        self.assertEqual(ny.origin, "warn-feed")
        wa = next(r for r in rows if r.state == "WA")
        self.assertIsNone(wa.notice_date)

    def test_missing_columns_raise(self):
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as f:
            f.write("foo,bar\n1,2\n")
        self.addCleanup(os.remove, f.name)
        with self.assertRaises(ValueError):
            parse_feed_csv(f.name)


class ForbiddenSourcesTest(unittest.TestCase):
    def test_warntracker_and_laborcurrent_are_refused(self):
        for url in ("https://www.warntracker.com/api/notices", "https://laborcurrent.com/data.csv", "https://api.laborcurrent.com/x"):
            with self.subTest(url=url), self.assertRaises(ForbiddenSource):
                assert_allowed(url)
        assert_allowed("https://api.github.com/repos/x/y")


if __name__ == "__main__":
    unittest.main()
