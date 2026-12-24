/**
 * Shared settings for the public distribution pages (calculators, WARN pages, free checklist).
 */

import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";
import type { WarnStateCode } from "./states";

export const SITE_URL = "https://www.novapivots.com";

/** The site-wide share image, for pages whose own openGraph block would otherwise drop it. */
export const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "NovaPivots: got a severance agreement? Know what to ask before you sign",
};

/**
 * States whose WARN pages search engines may index. The owner opened these on 2026-12-24
 * without a named reviewer (report edge 19 asked for one), after the federal rules and these
 * states' rules were compared with their official sources. Check a state's rules the same way
 * before adding it.
 */
export const OPEN_WARN_STATES: readonly WarnStateCode[] = ["CA", "WA"];

export type PageReview = { name: string; date: string; states: readonly WarnStateCode[] };

/**
 * The real person who reviewed the rules on the WARN pages (/layoffs and /warn), when, and
 * for which states (each includes the federal rules every page shows). Set it only when that
 * review happens; never invent a name or credentials. Until then the pages say "Rules last
 * checked" with the date. This doesn't decide what search engines see: OPEN_WARN_STATES does.
 */
export const PAGE_REVIEW: PageReview | null = null;

/** The review to name on a page: only when it covers every state the page is about. */
export function reviewFor(states: readonly WarnStateCode[] | undefined, review: PageReview | null = PAGE_REVIEW): PageReview | null {
  return review && states?.length && states.every((s) => review.states.includes(s)) ? review : null;
}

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
