/**
 * Small standalone pages for links in reminder email (unsubscribe, mark done, confirm
 * address). A GET only shows a page with a button; the button POSTs back to the same URL,
 * so link scanners that prefetch email links can't act for the user. No scripts, no
 * external resources, not indexed, and no Referer (the URL carries a token).
 */

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type LinkPage = {
  title: string;
  /** Paragraphs of plain text (escaped here). */
  lines: string[];
  /** A POST form back to `action`, with the token as a hidden field. */
  form?: { action: string; token: string; button: string; extra?: Record<string, string> };
  /** Plain links under the content. */
  links?: { href: string; label: string }[];
  status?: number;
};

const STYLE = `
:root{color-scheme:light dark;--bg:#f8fafc;--card:#fff;--fg:#111827;--muted:#4b5563;--accent:#1f4d3a;--accent-fg:#fff;--border:#e5e7eb}
@media (prefers-color-scheme:dark){:root{--bg:#0b1210;--card:#111a17;--fg:#e5e7eb;--muted:#a3aab5;--accent:#7cc4a4;--accent-fg:#0b1210;--border:#22302b}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
main{max-width:520px;margin:12vh auto;padding:0 16px}
.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:28px}
h1{font-size:22px;line-height:1.3;margin:0 0 12px}p{margin:0 0 12px;color:var(--muted)}
.brand{font-weight:600;color:var(--accent);margin:0 0 16px;font-size:14px}
button{font:inherit;font-weight:600;background:var(--accent);color:var(--accent-fg);border:0;border-radius:8px;padding:10px 18px;cursor:pointer;margin:4px 0 12px}
button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
a{color:var(--accent)}.links{display:flex;flex-wrap:wrap;gap:16px;margin-top:8px;font-size:15px}
`;

export function renderLinkPage(page: LinkPage): Response {
  const lines = page.lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("");
  const extra = Object.entries(page.form?.extra ?? {})
    .map(([k, v]) => `<input type="hidden" name="${escapeHtml(k)}" value="${escapeHtml(v)}">`)
    .join("");
  const form = page.form
    ? `<form method="post" action="${escapeHtml(page.form.action)}"><input type="hidden" name="t" value="${escapeHtml(page.form.token)}">${extra}<button type="submit">${escapeHtml(page.form.button)}</button></form>`
    : "";
  const links = page.links?.length
    ? `<div class="links">${page.links.map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`).join("")}</div>`
    : "";
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>${escapeHtml(page.title)} · NovaPivots</title><style>${STYLE}</style></head><body><main><div class="card"><p class="brand">NovaPivots</p><h1>${escapeHtml(page.title)}</h1>${lines}${form}${links}</div></main></body></html>`;
  return new Response(html, {
    status: page.status ?? 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  });
}

/** Signed email-link tokens are base64url pieces joined by dots ("v1.<payload>.<mac>"). */
export function cleanToken(value: string | null | undefined): string | null {
  if (!value) return null;
  const token = value.trim();
  return /^v1\.[A-Za-z0-9_-]{8,400}\.[A-Za-z0-9_-]{16,64}$/.test(token) ? token : null;
}

/**
 * True when an unsubscribe token is for the follow-up emails after sign-up, not for deadline
 * reminders. Only picks the page's wording: the backend checks the signature and reads the
 * same field (FollowUpService.TOKEN_SCOPE) to decide what stops.
 */
export function isFollowUpToken(token: string): boolean {
  const payload = Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8");
  return payload.split("|")[2] === "follow-ups";
}

/** The token from ?t= or, for a form post, the t field. */
export async function tokenFrom(req: Request, form: URLSearchParams | null): Promise<string | null> {
  const fromQuery = cleanToken(new URL(req.url).searchParams.get("t"));
  if (fromQuery) return fromQuery;
  return cleanToken(form?.get("t") ?? null);
}

/** Parses a form-encoded body (the confirm page's button, or RFC 8058's "List-Unsubscribe=One-Click"). */
export async function formBody(req: Request): Promise<URLSearchParams | null> {
  try {
    const text = await req.text();
    return new URLSearchParams(text.slice(0, 2000));
  } catch {
    return null;
  }
}
