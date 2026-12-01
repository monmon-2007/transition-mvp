/**
 * WARN screener (edge 22). Coverage turns on facts users often don't know (headcount,
 * site aggregation, exceptions), so this only ever produces an "if the law applies"
 * upper bound and questions, never a finding. Data: src/data/rules/state_warn.json.
 */

import data from "@/data/rules/state_warn.json";
import { daysBetween } from "@/lib/deadlines/dates";
import type { Provenance, Tier } from "./provenance";

export type WarnLawKey = "federal" | "CA" | "NY" | "NJ" | "WA";

type Law = {
  name: string;
  label?: string;
  noticeDays: number;
  employerThreshold: string;
  layoffThreshold: string;
  notes?: string[];
  severance?: { weeksPerFullYear: number; shortNoticeExtraWeeks: number; waiverNeeds: string };
  unresolved?: string;
  effectiveFrom?: string;
  citation: string;
  sourceLabel: string;
  sourceUrl: string;
  vendor?: string;
  listUrl?: string;
  listLabel?: string;
  tier: Tier;
  verifiedOn: string;
};

const DATA = data as unknown as {
  meta: { backPayCapDays: number; otherStatesList: { label: string; url: string; verifiedOn: string } };
  federal: Law;
  states: Record<string, Law>;
  lists: Record<string, { label: string; url: string; verifiedOn: string }>;
};

export const WARN_BACK_PAY_CAP_DAYS = DATA.meta.backPayCapDays;

export function warnLawFor(state: string | null | undefined): WarnLawKey {
  const code = state?.toUpperCase();
  return code && code in DATA.states ? (code as WarnLawKey) : "federal";
}

export function warnLaw(key: WarnLawKey): Law {
  return key === "federal" ? DATA.federal : DATA.states[key];
}

export function warnProvenance(key: WarnLawKey): Provenance {
  const law = warnLaw(key);
  return {
    label: law.sourceLabel,
    url: law.sourceUrl,
    citation: law.citation,
    tier: law.tier,
    verifiedOn: law.verifiedOn,
    effectiveFrom: law.effectiveFrom ?? null,
    vendor: law.vendor ?? null,
  };
}

export function warnVerifiedDates(): string[] {
  return [DATA.federal.verifiedOn, ...Object.values(DATA.states).map((l) => l.verifiedOn)];
}

/** Where a state publishes WARN notices, if we know a verified page. */
export function warnListFor(state: string | null | undefined): { label: string; url: string } | null {
  const code = state?.toUpperCase();
  if (!code) return null;
  const law = DATA.states[code];
  if (law?.listUrl) return { label: law.listLabel ?? `${law.name} WARN notices`, url: law.listUrl };
  const list = DATA.lists[code];
  return list ? { label: list.label, url: list.url } : null;
}

export const WARN_FALLBACK_LINK = DATA.meta.otherStatesList;

export type WarnInputs = {
  state?: string | null;
  noticeDate?: Date | null;
  separation?: Date | null;
  /** Gross pay per calendar day (annual salary ÷ 365 is a reasonable proxy). */
  dailyPay?: number | null;
  paidThroughNotice?: boolean | null;
  njFullYears?: number | null;
  njWeeklyFinal?: number | null;
  njWeeklyAverage?: number | null;
};

export type WarnResult = {
  lawKey: WarnLawKey;
  /** "federal", "New Jersey", ... for the approved sentence. */
  lawName: string;
  requiredDays: number;
  /** Days between written notice and separation, when both dates are known. */
  noticeDays: number | null;
  shortfall: number | null;
  /** min(shortfall, 60) × daily pay; null when it can't be computed or pay ran through notice. */
  backPayUpperBound: number | null;
  nj: { weeks: number; baseWeeks: number; shortNotice: boolean | null; weeklyRate: number | null; amount: number | null } | null;
  list: { label: string; url: string } | null;
  provenance: Provenance;
  law: Law;
};

export function warnScreen(inputs: WarnInputs): WarnResult {
  const lawKey = warnLawFor(inputs.state);
  const law = warnLaw(lawKey);
  const requiredDays = law.noticeDays;
  const noticeDays =
    inputs.noticeDate && inputs.separation ? Math.max(0, daysBetween(inputs.noticeDate, inputs.separation)) : null;
  const shortfall = noticeDays === null ? null : Math.max(0, requiredDays - noticeDays);
  const backPayUpperBound =
    shortfall !== null && inputs.dailyPay && inputs.dailyPay > 0 && inputs.paidThroughNotice !== true
      ? Math.round(Math.min(shortfall, WARN_BACK_PAY_CAP_DAYS) * inputs.dailyPay)
      : null;

  let nj: WarnResult["nj"] = null;
  if (lawKey === "NJ" && law.severance) {
    const baseWeeks = Math.max(0, Math.floor(inputs.njFullYears ?? 0)) * law.severance.weeksPerFullYear;
    const shortNotice = noticeDays === null ? null : noticeDays < requiredDays;
    const weeks = baseWeeks + (shortNotice ? law.severance.shortNoticeExtraWeeks : 0);
    const rates = [inputs.njWeeklyFinal, inputs.njWeeklyAverage].filter((r): r is number => typeof r === "number" && r > 0);
    const weeklyRate = rates.length ? Math.max(...rates) : null;
    nj = { weeks, baseWeeks, shortNotice, weeklyRate, amount: weeklyRate !== null ? Math.round(weeks * weeklyRate) : null };
  }

  return {
    lawKey,
    lawName: lawKey === "federal" ? "federal" : law.name,
    requiredDays,
    noticeDays,
    shortfall,
    backPayUpperBound,
    nj,
    list: warnListFor(inputs.state),
    provenance: warnProvenance(lawKey),
    law,
  };
}
