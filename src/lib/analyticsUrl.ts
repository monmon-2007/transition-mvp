/** Campaign tags are the only query params analytics needs; everything else may be private. */
const ALLOWED_PARAMS = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"]);

/** Pages whose next path segment identifies one person's document or acts as an access link. */
const PRIVATE_SEGMENT = /^\/(agreement|brief|cal)\/[^/]+/;

/** Removes tokens, emails and private ids from a page URL. Returns null if it can't be parsed. */
export function redactAnalyticsUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    for (const key of [...parsed.searchParams.keys()]) {
      if (!ALLOWED_PARAMS.has(key)) parsed.searchParams.delete(key);
    }
    parsed.pathname = parsed.pathname.replace(PRIVATE_SEGMENT, "/$1/redacted");
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Redacts every URL and pathname in an event's properties (current page, referrer, first visit...). */
export function scrubAnalyticsProperties<T extends Record<string, unknown>>(properties: T): T {
  const out: Record<string, unknown> = { ...properties };
  for (const [key, value] of Object.entries(out)) {
    if (typeof value !== "string") continue;
    if (/^https?:\/\//i.test(value)) {
      out[key] = redactAnalyticsUrl(value) ?? "redacted";
    } else if (key.endsWith("pathname")) {
      out[key] = value.replace(PRIVATE_SEGMENT, "/$1/redacted");
    }
  }
  return out as T;
}
