"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { redactAnalyticsUrl } from "@/lib/analyticsUrl";
import { isEmbedPath } from "@/lib/anonymousAnalytics";

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = redactAnalyticsUrl(event.url);
  return url && !isEmbedPath(new URL(url).pathname) ? { ...event, url } : null;
}

/** Vercel Web Analytics. It counts every visit and stores nothing on the device (see /privacy). */
export default function VercelAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
