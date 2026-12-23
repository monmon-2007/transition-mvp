"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { redactAnalyticsUrl } from "@/lib/analyticsUrl";
import { hasAnalyticsConsent, useAnalyticsConsent } from "@/lib/cookieConsent";

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  if (!hasAnalyticsConsent()) return null;
  const url = redactAnalyticsUrl(event.url);
  return url ? { ...event, url } : null;
}

/** Vercel Web Analytics, loaded only after the visitor accepts analytics (see /privacy). */
export default function VercelAnalytics() {
  return useAnalyticsConsent() ? <Analytics beforeSend={beforeSend} /> : null;
}
