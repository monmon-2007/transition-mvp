/**
 * Only allow same-origin relative paths as post-login redirects
 * (blocks "https://evil.com", "//evil.com", "/\\evil.com", "javascript:").
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/onboarding"): string {
  if (!raw || typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\\]/.test(raw)) return fallback;
  try {
    const base = "http://same-origin.invalid";
    const url = new URL(raw, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

const KEY = "novapivots:after-verify";

/**
 * New accounts confirm their email before signing in, and that link opens /login?verified=1
 * without the page they came for. Keep it in this browser so they still end up there.
 * Registering without a destination clears an older one.
 */
export function rememberNext(raw: string | null): void {
  try {
    if (raw) localStorage.setItem(KEY, raw);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: they land on the default page */
  }
}

/** The remembered destination. Not yet checked: pass it through safeNextPath. */
export function recallNext(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
