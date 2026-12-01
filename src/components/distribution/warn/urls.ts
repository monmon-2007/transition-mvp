/**
 * URL scheme (report edge 19):
 *   /layoffs                                         index (filters: noindex,follow)
 *   /layoffs/{company-slug}                          company page
 *   /layoffs/{company-slug}/{state}-{yyyy-mm-dd}     canonical notice page (amendments fold in)
 *   /warn/{state-name}                               state hub
 *   /warn/{state-name}/{yyyy-mm}                     month archive (noindex,follow)
 *   /plan?state=ca&date=2027-01-15&company=acme      free plan prefilled with public notice data only (noindex)
 */

import { WARN_STATES, type WarnStateCode } from "../states";

export function companyPath(slug: string): string {
  return `/layoffs/${slug}`;
}

export function noticePath(n: { company_slug: string; url_key: string }): string {
  return `/layoffs/${n.company_slug}/${n.url_key}`;
}

export function hubPath(code: WarnStateCode): string {
  return `/warn/${WARN_STATES[code].slug}`;
}

export function monthPath(code: WarnStateCode, month: string): string {
  return `/warn/${WARN_STATES[code].slug}/${month}`;
}

/** "2026-11" -> true; also rejects impossible months. */
export function isMonthParam(value: string): boolean {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  return !!m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 2000 && +m[1] <= 2100;
}

/**
 * "Make my free plan" link. Public notice data only (state, the notice's own effective
 * date, company slug), never anything the visitor typed.
 */
export function planHref(n: { state: string; effective_date: string | null; company_slug: string }): string {
  const params = new URLSearchParams({ state: n.state.toLowerCase() });
  if (n.effective_date) params.set("date", n.effective_date);
  params.set("company", n.company_slug);
  return `/plan?${params.toString()}`;
}

export type ShareChannel = "native" | "copy" | "slack" | "linkedin" | "whatsapp";

/** Report edge 20: utm_source=share&utm_medium={channel}&utm_campaign=notice, and nothing else. */
export function shareUrl(absoluteUrl: string, channel: ShareChannel): string {
  const url = new URL(absoluteUrl);
  url.search = "";
  url.hash = "";
  url.searchParams.set("utm_source", "share");
  url.searchParams.set("utm_medium", channel);
  url.searchParams.set("utm_campaign", "notice");
  return url.toString();
}
