"""WARN Feed (CC BY 4.0): latest release download with license and staleness checks.

Order matters: the license and the release date are checked before any data is
downloaded, and a feed that fails either check contributes nothing to the run.
"""

from __future__ import annotations

import base64
import csv
import datetime as dt
import hashlib
import io
import json
import os
from dataclasses import asdict, dataclass
from typing import Callable, Dict, List, Optional, Tuple

from . import config
from .dates import parse_date, parse_timestamp_date
from .http import HttpError, http_get
from .names import clean_text
from .records import ORIGIN_FEED, RawNotice, parse_employees

HttpGet = Callable[..., Tuple[int, bytes]]

# Repository licenses that cover code, not data: the data license is then read from the dataset card.
CODE_LICENSES = {"MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD", "Unlicense"}
CC_BY_MARKERS = ("attribution 4.0 international", "creativecommons.org/licenses/by/4.0")


@dataclass
class FeedResult:
    status: str  # ok | stale | license-check-failed | failed | skipped
    reason: Optional[str] = None
    via: Optional[str] = None  # github | huggingface | local
    release_tag: Optional[str] = None
    published_on: Optional[str] = None
    age_days: Optional[int] = None
    license_spdx: Optional[str] = None
    license_source: Optional[str] = None
    license_sha256: Optional[str] = None
    csv_path: Optional[str] = None
    csv_sha256: Optional[str] = None

    def to_meta(self) -> dict:
        data = {k: v for k, v in asdict(self).items() if v is not None and k != "csv_path"}
        data["credit"] = config.FEED_CREDIT
        return data


def _json(http: HttpGet, url: str) -> dict:
    status, body = http(url, accept="application/vnd.github+json" if "api.github.com" in url else "application/json")
    if status != 200:
        raise HttpError(url, status)
    return json.loads(body.decode("utf-8"))


def text_is_cc_by_4(text: str) -> bool:
    lower = " ".join(text.lower().split())
    return any(marker in lower for marker in CC_BY_MARKERS)


def check_license(http: HttpGet, tag: Optional[str]) -> Tuple[bool, dict]:
    """True when the repository or, for code-licensed repositories, the dataset card says CC BY 4.0."""
    info: dict = {}
    gh_spdx = None
    gh_text = ""
    try:
        url = config.FEED_LICENSE_API + ("?ref=%s" % tag if tag else "")
        data = _json(http, url)
        gh_spdx = ((data.get("license") or {}).get("spdx_id")) or None
        content = data.get("content") or ""
        raw = base64.b64decode(content) if data.get("encoding") == "base64" else content.encode("utf-8")
        gh_text = raw.decode("utf-8", "replace")
        info["license_sha256"] = hashlib.sha256(raw).hexdigest()
        info["license_path"] = data.get("path")
    except HttpError as e:
        if e.status != 404:
            info["license_error"] = str(e)
    except (ValueError, KeyError) as e:
        info["license_error"] = "unreadable license response: %s" % e

    if gh_spdx == config.FEED_LICENSE_SPDX or (gh_text and text_is_cc_by_4(gh_text)):
        info.update(license_spdx=config.FEED_LICENSE_SPDX, license_source="github")
        return True, info
    if gh_spdx and gh_spdx not in CODE_LICENSES and gh_spdx != "NOASSERTION":
        info.update(license_spdx=gh_spdx, license_source="github")
        return False, info

    # No license file, or a code license: the dataset card states the data license.
    try:
        card = _json(http, config.FEED_HF_API)
    except (HttpError, ValueError) as e:
        info["card_error"] = str(e)
        return False, info
    card_license = str(((card.get("cardData") or {}).get("license")) or "").lower()
    info["card_license"] = card_license or None
    if card_license == "cc-by-4.0":
        if "license_sha256" not in info:
            info["license_sha256"] = hashlib.sha256(card_license.encode("utf-8")).hexdigest()
        info.update(license_spdx=config.FEED_LICENSE_SPDX, license_source="huggingface-card")
        return True, info
    info.update(license_spdx=card_license or gh_spdx, license_source="huggingface-card")
    return False, info


def _age(today: dt.date, published: Optional[dt.date]) -> Optional[int]:
    return (today - published).days if published else None


def _download(http: HttpGet, url: str, dest: str, expected_sha256: Optional[str] = None) -> str:
    status, body = http(url, accept="text/csv,application/octet-stream,*/*")
    if status != 200:
        raise HttpError(url, status)
    digest = hashlib.sha256(body).hexdigest()
    if expected_sha256 and digest != expected_sha256:
        raise HttpError(url, status, "sha256 mismatch: got %s, release says %s" % (digest, expected_sha256))
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "wb") as f:
        f.write(body)
    return digest


def fetch_feed(work_dir: str, today: dt.date, max_age_days: int = config.FEED_MAX_AGE_DAYS, http: HttpGet = http_get) -> FeedResult:
    """GitHub release first; the Hugging Face mirror if GitHub can't be read."""
    dest = os.path.join(work_dir, "warn_feed.csv")
    try:
        release = _json(http, config.FEED_RELEASE_API)
        tag = release.get("tag_name")
        published = parse_timestamp_date(release.get("published_at"))
        age = _age(today, published)
        base = dict(via="github", release_tag=tag, published_on=published.isoformat() if published else None, age_days=age)
        asset = next((a for a in release.get("assets") or [] if a.get("name") == config.FEED_ASSET_NAME), None)
        if asset is None:
            raise HttpError(config.FEED_RELEASE_API, 200, "release %s has no %s" % (tag, config.FEED_ASSET_NAME))
        if age is None or age > max_age_days:
            return FeedResult(status="stale", reason="latest release %s is %s days old (limit %d)" % (tag, age, max_age_days), **base)
        ok, lic = check_license(http, tag)
        lic_fields = {k: lic.get(k) for k in ("license_spdx", "license_source", "license_sha256")}
        if not ok:
            return FeedResult(status="license-check-failed", reason="license is not CC BY 4.0: %s" % json.dumps(lic, sort_keys=True), **base, **lic_fields)
        digest = (asset.get("digest") or "").split(":", 1)[-1] or None
        sha = _download(http, asset["browser_download_url"], dest, digest)
        return FeedResult(status="ok", csv_path=dest, csv_sha256=sha, **base, **lic_fields)
    except (HttpError, ValueError, KeyError) as gh_error:
        github_problem = str(gh_error)

    # Fallback: the Hugging Face mirror.
    try:
        card = _json(http, config.FEED_HF_API)
        published = parse_timestamp_date(card.get("lastModified"))
        age = _age(today, published)
        base = dict(
            via="huggingface",
            release_tag="hf:%s" % str(card.get("sha") or "")[:12],
            published_on=published.isoformat() if published else None,
            age_days=age,
        )
        if age is None or age > max_age_days:
            return FeedResult(
                status="stale",
                reason="GitHub unavailable (%s); mirror last updated %s days ago (limit %d)" % (github_problem, age, max_age_days),
                **base,
            )
        card_license = str(((card.get("cardData") or {}).get("license")) or "").lower()
        if card_license != "cc-by-4.0":
            return FeedResult(status="license-check-failed", reason="dataset card license is %r" % card_license, license_spdx=card_license or None, license_source="huggingface-card", **base)
        sha = _download(http, config.FEED_HF_CSV, dest)
        return FeedResult(
            status="ok",
            csv_path=dest,
            csv_sha256=sha,
            license_spdx=config.FEED_LICENSE_SPDX,
            license_source="huggingface-card",
            license_sha256=hashlib.sha256(card_license.encode("utf-8")).hexdigest(),
            **base,
        )
    except (HttpError, ValueError, KeyError) as hf_error:
        return FeedResult(status="failed", reason="GitHub: %s; Hugging Face: %s" % (github_problem, hf_error))


# ── Parsing ──────────────────────────────────────────────────────────────────

FEED_COLUMNS = (
    "id",
    "state",
    "company",
    "company_canonical",
    "company_dba",
    "location",
    "employees_affected",
    "notice_date",
    "effective_date",
    "notice_type",
    "first_seen",
)


def parse_feed_csv(path: str, states=config.STATE_CODES) -> Tuple[List[RawNotice], Dict[str, int]]:
    """Feed rows for our states. Returns (rows, counts per state)."""
    with open(path, newline="", encoding="utf-8-sig") as f:
        text = f.read()
    reader = csv.DictReader(io.StringIO(text))
    missing = [c for c in ("state", "company", "notice_date", "effective_date") if c not in (reader.fieldnames or [])]
    if missing:
        raise ValueError("WARN Feed CSV is missing columns %s; header was %s" % (missing, reader.fieldnames))
    wanted = set(states)
    rows: List[RawNotice] = []
    counts: Dict[str, int] = {}
    for rec in reader:
        state = (rec.get("state") or "").strip().upper()
        company = clean_text(rec.get("company"))
        if state not in wanted or not company:
            continue
        notice, precision = parse_date(rec.get("notice_date"))
        effective, _ = parse_date(rec.get("effective_date"))
        location = clean_text(rec.get("location"))
        rows.append(
            RawNotice(
                state=state,
                company_as_filed=company,
                origin=ORIGIN_FEED,
                dba=clean_text(rec.get("company_dba")),
                location_as_filed=location,
                # The feed's location is free text ("Bradford, McKean", "Various", "Remote").
                city=location if location and "," not in location and location.lower() not in {"various", "remote", "statewide", "multiple"} else None,
                employees=parse_employees(rec.get("employees_affected")),
                notice_date=notice,
                notice_precision=precision,
                effective_date=effective,
                notice_type=clean_text(rec.get("notice_type")),
                source_id=clean_text(rec.get("id")),
            )
        )
        counts[state] = counts.get(state, 0) + 1
    return rows, counts
