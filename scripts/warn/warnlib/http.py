"""Tiny HTTP GET on urllib, with the forbidden-source guard. Tests inject a fake instead."""

from __future__ import annotations

import os
import urllib.error
import urllib.parse
import urllib.request
from typing import Optional, Tuple

from . import config


class HttpError(Exception):
    def __init__(self, url: str, status: int, detail: Optional[str] = None):
        self.url = url
        self.status = status
        super().__init__("%s returned %s%s" % (url, status, ": %s" % detail if detail else ""))


class ForbiddenSource(Exception):
    """Raised for hosts whose terms forbid reuse (WARNTracker, LaborCurrent)."""


def assert_allowed(url: str) -> None:
    host = (urllib.parse.urlparse(url).hostname or "").lower()
    for banned in config.FORBIDDEN_HOSTS:
        if host == banned or host.endswith("." + banned):
            raise ForbiddenSource("refusing to fetch %s: its terms forbid reuse of its data" % url)


def http_get(url: str, accept: str = "*/*", timeout: int = 120) -> Tuple[int, bytes]:
    assert_allowed(url)
    headers = {"User-Agent": config.USER_AGENT, "Accept": accept}
    token = os.environ.get("GITHUB_TOKEN")
    if token and urllib.parse.urlparse(url).hostname == "api.github.com":
        headers["Authorization"] = "Bearer %s" % token
    request = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:  # noqa: S310 (fixed https URLs)
            return response.status, response.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read() or b""
    except urllib.error.URLError as e:
        raise HttpError(url, 0, str(e.reason))
