"""Company and place names: canonical display names, identity keys and URL slugs."""

from __future__ import annotations

import hashlib
import re
import unicodedata
from typing import Iterable, Optional, Tuple

# Legal-form words, normalized. Identity keys keep them (so "ABC Inc" and "ABC LLC" stay
# different companies unless proven otherwise); slugs and display names drop them.
LEGAL_FORMS = {
    "inc": "inc",
    "incorporated": "inc",
    "corp": "corp",
    "corporation": "corp",
    "co": "co",
    "company": "co",
    "llc": "llc",
    "ltd": "ltd",
    "limited": "ltd",
    "lp": "lp",
    "llp": "llp",
    "lllp": "lllp",
    "pllc": "pllc",
    "pc": "pc",
    "plc": "plc",
    "na": "na",
    "gmbh": "gmbh",
    "ag": "ag",
    "sa": "sa",
    "bv": "bv",
    "nv": "nv",
}
# Dotted or spaced spellings that collapse before tokenizing: "L.L.C.", "L L C", "Inc."
_DOTTED = [
    (re.compile(r"\bl\s*\.?\s*l\s*\.?\s*c\b\.?", re.I), " llc "),
    (re.compile(r"\bl\s*\.?\s*l\s*\.?\s*p\b\.?", re.I), " llp "),
    (re.compile(r"\bl\s*\.\s*p\b\.?", re.I), " lp "),
    (re.compile(r"\bp\s*\.\s*c\b\.?", re.I), " pc "),
    (re.compile(r"\bn\s*\.\s*a\b\.?", re.I), " na "),
]
_DBA = re.compile(r"\s*(?:\(|,)?\s*\b(?:d\s*/\s*b\s*/\s*a|d\.b\.a\.?|dba|doing business as)\b[\s:]*", re.I)
_WS = re.compile(r"\s+")
SLUG_MAX = 60


def clean_text(value: object) -> Optional[str]:
    """Collapses whitespace; empty -> None."""
    if value is None:
        return None
    text = _WS.sub(" ", str(value)).strip()
    if not text or text.lower() in {"nan", "none", "null", "n/a"}:
        return None
    return text


def ascii_fold(text: str) -> str:
    """'Café Société' -> 'Cafe Societe'."""
    return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")


def split_dba(name: str) -> Tuple[str, Optional[str]]:
    """'Acme Corp dba Acme Cloud' -> ('Acme Corp', 'Acme Cloud')."""
    m = _DBA.search(name)
    if not m or m.start() == 0:
        return name, None
    company = name[: m.start()].strip(" ,(")
    dba = name[m.end():].strip(" )")
    return company or name, (dba or None)


_INITIALS = re.compile(r"\b[a-z](?:\.[a-z])+\.?")


def _tokens(name: str) -> list:
    text = ascii_fold(name).lower().replace("&", " and ").replace("+", " and ")
    # Dotted initials collapse: "s.a." -> "sa", "l.l.c." -> "llc", "j.p." -> "jp".
    text = _INITIALS.sub(lambda m: m.group(0).replace(".", ""), text)
    for pattern, repl in _DOTTED:
        text = pattern.sub(repl, text)
    text = re.sub(r"[^a-z0-9]+", " ", text)
    tokens = text.split()
    if tokens and tokens[0] == "the" and len(tokens) > 1:
        tokens = tokens[1:]
    return tokens


def _split_legal(tokens: list) -> Tuple[list, list]:
    """Peels legal-form words off the end: ['acme', 'co', 'inc'] -> (['acme'], ['co', 'inc'])."""
    core = list(tokens)
    forms = []
    while len(core) > 1 and core[-1] in LEGAL_FORMS:
        forms.insert(0, LEGAL_FORMS[core.pop()])
    # "Smith & Co." -> core ["smith"], not ["smith", "and"].
    if forms and len(core) > 1 and core[-1] == "and":
        core.pop()
    return core, forms


def company_key(name: str) -> str:
    """Identity key: case, punctuation and spelling of the legal form don't matter; the form does.

    'Acme Corp.' == 'ACME CORPORATION' -> 'acme|corp'; 'Acme LLC' -> 'acme|llc'.
    """
    core, forms = _split_legal(_tokens(split_dba(name)[0]))
    return " ".join(core) + "|" + " ".join(forms)


def match_key(name: str) -> str:
    """Looser key for matching the same filing across sources: legal form ignored."""
    core, _ = _split_legal(_tokens(split_dba(name)[0]))
    return " ".join(core)


def canonical_name(name: str) -> str:
    """Display name: the filed name without its trailing legal form or punctuation.

    'Example Cloud Systems, Inc.' -> 'Example Cloud Systems'; 'Acme Corp' -> 'Acme'.
    """
    company = split_dba(clean_text(name) or "")[0]
    text = company
    for _ in range(3):
        m = re.search(
            r"[\s,]+(?:inc|incorporated|corp|corporation|co|company|llc|l\.l\.c|ltd|limited|lp|l\.p|llp|lllp|pllc|pc|p\.c|plc|n\.a|gmbh|ag|sa|s\.a|bv|b\.v|nv|n\.v)\.?$",
            text,
            re.I,
        )
        if not m or m.start() == 0:
            break
        text = text[: m.start()]
    text = text.strip(" ,.;-")
    return text or company


def slug_base(name: str) -> str:
    """Lowercase ASCII words joined by hyphens, without Inc/LLC/Corp: 'Acme Corp.' -> 'acme'."""
    core, _ = _split_legal(_tokens(split_dba(name)[0]))
    slug = "-".join(core) or "company"
    if len(slug) > SLUG_MAX:
        slug = slug[:SLUG_MAX].rsplit("-", 1)[0]
    return slug


def assign_slug(base: str, state: str, taken: Iterable[str]) -> str:
    """The bare slug if free, else '{base}-{state}', else '{base}-{state}-2', -3, ..."""
    used = set(taken)
    if base not in used:
        return base
    candidate = "%s-%s" % (base, state.lower())
    n = 2
    while candidate in used:
        candidate = "%s-%s-%d" % (base, state.lower(), n)
        n += 1
    return candidate


def location_key(*parts: Optional[str]) -> str:
    """Normalized place for folding: 'SAN JOSE, CA' and 'San Jose' -> 'san jose'."""
    for part in parts:
        if part:
            text = ascii_fold(part).lower()
            text = re.sub(r",?\s*\b(ca|ny|tx|wa|nj|il)\b\s*\d{0,5}$", "", text)
            text = re.sub(r"[^a-z0-9]+", " ", text).strip()
            if text:
                return text
    return ""


def place_slug(text: Optional[str]) -> str:
    return re.sub(r"[^a-z0-9]+", "-", ascii_fold(text or "").lower()).strip("-")


def display_place(text: Optional[str]) -> Optional[str]:
    """Title-cases ALL-CAPS place names ('SAN JOSE' -> 'San Jose'); leaves mixed case alone."""
    text = clean_text(text)
    if not text:
        return None
    if text.isupper():
        return " ".join(w.capitalize() if len(w) > 2 or w.isalpha() else w for w in text.lower().split(" "))
    return text


def short_hash(*parts: object) -> str:
    raw = "|".join("" if p is None else str(p) for p in parts)
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:16]
