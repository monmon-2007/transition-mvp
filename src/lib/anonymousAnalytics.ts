/**
 * What PostHog may receive about a visitor who hasn't accepted analytics cookies: page views and
 * our own named events, with nothing they told us. /privacy describes this, so keep them in step.
 */
type AnalyticsEvent = {
  event: string;
  properties: Record<string, unknown>;
  $set?: Record<string, unknown>;
  $set_once?: Record<string, unknown>;
};

/** Our own properties that say which button or page was used, never what someone answered. */
const ALLOWED_PROPERTIES = new Set([
  "token",
  "distinct_id",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "ref",
  "location",
  "source",
  "plan",
  "access",
  "free",
  "kind",
  "from_preview",
]);

/** Calculators embedded on other sites aren't counted: we don't follow people across websites. */
export function isEmbedPath(pathname: unknown): boolean {
  return typeof pathname === "string" && /^\/embed(\/|$)/.test(pathname);
}

/** Returns the event to send without consent, or null if it shouldn't be sent. */
export function toAnonymousEvent<T extends AnalyticsEvent>(event: T): T | null {
  // "$" events are PostHog's automatic ones (clicks, scrolling, page exits).
  if (event.event.startsWith("$") && event.event !== "$pageview") return null;
  if (isEmbedPath(event.properties.$pathname)) return null;
  const properties = Object.fromEntries(
    Object.entries(event.properties).filter(
      ([key]) => ALLOWED_PROPERTIES.has(key) || (key.startsWith("$") && !key.startsWith("$session_entry_")),
    ),
  );
  return { ...event, properties, $set: undefined, $set_once: undefined };
}
