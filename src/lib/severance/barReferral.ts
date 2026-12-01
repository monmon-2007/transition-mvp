import data from "@/data/bar_lrs.json";
import { FINDING_A_LAWYER, fill } from "./copy";

export type BarReferral = {
  state: string;
  stateName: string;
  name: string | null;
  scope: string | null;
  url: string | null;
  fee_note: string | null;
  fee_source_quote: string | null;
  last_verified: string | null;
  verified: boolean;
};

const STATES = data.states as BarReferral[];

/** The verified referral service for a state (two-letter code or full name), if we have one. */
export function barReferralFor(state: string | null | undefined): BarReferral | null {
  if (!state) return null;
  const s = state.trim().toLowerCase();
  const row = STATES.find((r) => r.state.toLowerCase() === s || r.stateName.toLowerCase() === s);
  return row && row.verified && row.url ? row : null;
}

/** Where to send someone whose state has no verified entry. */
export const BAR_FALLBACK = data.fallback as { name: string; url: string; verified: boolean };

/** "December 2026" from the general note's verification date. */
export function verifiedMonthYear(iso: string = data.general.last_verified): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** The approved [Finding a lawyer] sentence with the month filled; {link} is rendered by the caller. */
export function findingALawyerParts(): { before: string; after: string } {
  const text = fill(FINDING_A_LAWYER, { month_year: verifiedMonthYear() });
  const [before, after] = text.split("{link}");
  return { before, after: after ?? "" };
}

/** Best-effort state from free text such as "Austin, TX" or "California". */
export function stateFromText(text: string | null | undefined): string | null {
  if (!text) return null;
  const t = text.trim();
  for (const r of STATES) {
    if (new RegExp(`\\b${r.stateName}\\b`, "i").test(t)) return r.state;
  }
  const m = t.match(/\b([A-Z]{2})\b(?!.*\b[A-Z]{2}\b)/);
  if (m && STATES.some((r) => r.state === m[1])) return m[1];
  return null;
}

export const ALL_BAR_REFERRALS = STATES;
