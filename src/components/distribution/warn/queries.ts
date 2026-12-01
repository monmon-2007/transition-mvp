/**
 * Pure queries over the WARN dataset. Pages call them through data.ts; tests call them
 * with small in-memory datasets.
 */

import type { WarnStateCode } from "../states";
import type { WarnChange, WarnCompany, WarnDataset, WarnNotice } from "./types";

/** Newest first: by notice date, then effective date, then id. */
export function byNewest(a: WarnNotice, b: WarnNotice): number {
  const ad = a.notice_date ?? a.effective_date ?? "";
  const bd = b.notice_date ?? b.effective_date ?? "";
  if (ad !== bd) return bd.localeCompare(ad);
  const ae = a.effective_date ?? "";
  const be = b.effective_date ?? "";
  if (ae !== be) return be.localeCompare(ae);
  return a.notice_id.localeCompare(b.notice_id);
}

export function findCompany(data: WarnDataset, slug: string): WarnCompany | null {
  return data.companies.find((c) => c.company_slug === slug) ?? null;
}

export function companyNotices(data: WarnDataset, slug: string): WarnNotice[] {
  return data.notices.filter((n) => n.company_slug === slug).sort(byNewest);
}

export type NoticeLookup = { notice: WarnNotice; redirect: boolean } | null;

/** The notice for /layoffs/{slug}/{key}; `redirect` when the key is an old alias. */
export function findNotice(data: WarnDataset, slug: string, key: string): NoticeLookup {
  const inCompany = data.notices.filter((n) => n.company_slug === slug);
  const exact = inCompany.find((n) => n.url_key === key);
  if (exact) return { notice: exact, redirect: false };
  const alias = inCompany.find((n) => n.url_aliases.includes(key));
  return alias ? { notice: alias, redirect: true } : null;
}

export function stateNotices(data: WarnDataset, code: WarnStateCode): WarnNotice[] {
  return data.notices.filter((n) => n.state === code).sort(byNewest);
}

/** Notices still listed by their source (withdrawn ones stay reachable but out of lists). */
export function listed(notices: WarnNotice[]): WarnNotice[] {
  return notices.filter((n) => n.status !== "no-longer-listed");
}

export function noticeMonth(n: WarnNotice): string | null {
  return n.notice_date ? n.notice_date.slice(0, 7) : null;
}

/** The last `months` calendar months ending with `today`'s month, oldest first, as "YYYY-MM". */
export function monthRange(today: Date, months: number): string[] {
  const out: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

/** Notices filed per month (by notice date), for the hub chart. Withdrawn notices excluded. */
export function monthlyCounts(notices: WarnNotice[], today: Date, months = 12): { month: string; notices: number; employees: number }[] {
  const range = monthRange(today, months);
  const counts = new Map(range.map((m) => [m, { notices: 0, employees: 0 }]));
  for (const n of listed(notices)) {
    const m = noticeMonth(n);
    const slot = m ? counts.get(m) : undefined;
    if (slot) {
      slot.notices += 1;
      slot.employees += n.employees_affected ?? 0;
    }
  }
  return range.map((month) => ({ month, ...counts.get(month)! }));
}

/** Months that have at least one notice, newest first. */
export function monthsWithNotices(notices: WarnNotice[]): string[] {
  return [...new Set(notices.map(noticeMonth).filter((m): m is string => !!m))].sort().reverse();
}

export function noticesInMonth(notices: WarnNotice[], month: string): WarnNotice[] {
  return notices.filter((n) => noticeMonth(n) === month).sort(byNewest);
}

export function noticeChanges(data: WarnDataset, n: WarnNotice): WarnChange[] {
  const ids = new Set([n.notice_id, ...n.previous_ids]);
  return data.changes.filter((c) => ids.has(c.notice_id)).sort((a, b) => b.date.localeCompare(a.date));
}

/** When the pipeline last confirmed this notice at its source. */
export function lastChecked(data: WarnDataset, n: WarnNotice): string {
  if (n.status === "no-longer-listed") return n.last_seen;
  const key = n.origin === "warn-feed" ? "warn-feed" : `state-direct:${n.state}`;
  const success = data.meta.sources?.[key]?.last_success ?? null;
  return success && success > n.last_seen ? success : n.last_seen;
}
