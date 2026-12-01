/** Share copy (report edge 20). Public notice facts only; never anything a visitor entered. */

import { longDateText } from "../format";

export const SHARE_HEADING = "Send this to your team. It shows the dates that apply to everyone in this layoff, never your details.";

export type ShareFacts = { company: string; employees: number | null; effectiveDate: string | null };

/** "{Company} filed a WARN notice for {N} people effective {date}. This page lists ... : {url}" */
export function sharePrefill(facts: ShareFacts, url: string): string {
  const who = facts.employees != null ? ` for ${facts.employees.toLocaleString("en-US")} ${facts.employees === 1 ? "person" : "people"}` : "";
  const when = facts.effectiveDate ? ` effective ${longDateText(facts.effectiveDate)}` : "";
  return `${facts.company} filed a WARN notice${who}${when}. This page lists the COBRA, unemployment, final-pay and visa deadlines with official sources: ${url}`;
}

/** OG image line (report edge 20): "The deadlines that start on {date}, with sources". */
export function ogTagline(effectiveDate: string | null): string {
  return effectiveDate ? `The deadlines that start on ${longDateText(effectiveDate)}, with sources` : "The deadlines that follow a WARN notice, with sources";
}

export function linkedInShareUrl(url: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}

export function whatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
