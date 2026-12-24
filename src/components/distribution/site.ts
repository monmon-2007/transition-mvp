/**
 * Shared settings for the public distribution pages (calculators, WARN pages, free checklist).
 */

import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";

export const SITE_URL = "https://www.novapivots.com";

/** The site-wide share image, for pages whose own openGraph block would otherwise drop it. */
export const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "NovaPivots: got a severance agreement? Know what to ask before you sign",
};

/**
 * The real person who reviewed the rule content on the WARN pages (/layoffs and /warn), and when. Set it when that
 * review happens; never invent credentials. Until it's set, those pages show "Rules last checked"
 * instead, and WARN pages stay noindex (report edge 19: "a real named reviewer").
 */
export const PAGE_REVIEW: { name: string; date: string } | null = null;

/** Approved copy (report edge 18). */
export const CALCULATOR_PRIVACY_LINE = "Runs in your browser; nothing is stored.";
export const EMBED_CREDIT = "Calculator by NovaPivots";

/** Where readers report a correction. */
export const CORRECTIONS_HREF = "/contact";

/** Approved price string (report edge 4), built from the same constants as the pricing page. */
export const PASS_PRICE_LINE = `$${PASS_PRICE_USD} one-time (USD) · ${PASS_DAYS} days of access · no subscription, no auto-renew · 14-day full refund`;

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
