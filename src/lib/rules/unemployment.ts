/**
 * State unemployment insurance facts (edge 10). Data: src/data/rules/state_ui.json.
 * Benefit amounts and weeks: DOL Significant Provisions, July 2026 (re-transcribe each
 * January and July). When a state announces a new maximum before DOL's next table, it goes in
 * that row's `next` with the state's own source, and applies itself on its start date;
 * remove it when the DOL figure catches up. Where DOL's one-line severance summary leaves out
 * something that changes the answer, `severanceRule` states the state's own rule instead,
 * with its own source. Waiting-week, severance, notice-pay and vacation flags: DOL's 2023
 * Comparison, the latest DOL has published, labeled as such wherever shown.
 */

import data from "@/data/rules/state_ui.json";
import { US_STATES } from "@/lib/usStates";
import { expandDolAbbreviations, longDate, usd } from "./format";
import type { Provenance } from "./provenance";

export type UiCode = "A" | "P" | "other" | null;

/** A maximum the state has announced for a later date, ahead of DOL's next table. */
export type UiMaxChange = {
  /** ISO date the new maximum starts. */
  from: string;
  wbaMax: number[];
  /** The state said claims filed before `from` keep the old maximum. */
  newClaimsOnly?: boolean;
  label: string;
  shortLabel: string;
  url: string;
  verifiedOn: string;
};

/** The state's own severance rule, shown instead of DOL's summary. */
export type UiSeveranceRule = {
  text: string;
  label: string;
  shortLabel: string;
  url: string;
  citation: string;
  verifiedOn: string;
};

export type UiRow = {
  wbaMin: number[];
  wbaMax: number[];
  wbaMaxKind?: "dependents" | "two_maxima" | "no_cap_dependents";
  weeks: [number, number];
  weeksKind?: "uniform" | "varies";
  waiting: "unpaid" | "none" | "paid_later";
  waitingNote?: string;
  waitingWaivedForWarn?: boolean;
  notice: UiCode;
  noticeNote?: string;
  severance: UiCode;
  severanceNote?: string;
  severanceFormula?: "florida_weeks" | "colorado_postponement";
  severanceRule?: UiSeveranceRule;
  vacation: UiCode;
  vacationNote?: string;
  next?: UiMaxChange;
  /** Set by uiRow once `next` has started: the maximum it replaced. */
  previousMax?: number[];
};

type Meta = {
  benefits: { label: string; shortLabel: string; url: string; citation: string; tier: "primary"; asOf: string; verifiedOn: string };
  flags: { label: string; shortLabel: string; url: string; waitingWeekUrl: string; citation: string; tier: "primary"; asOf: string; verifiedOn: string };
  filing: { label: string; url: string; verifiedOn: string };
};

const DATA = data as unknown as { meta: Meta; states: Record<string, UiRow> };

export const UI_META = DATA.meta;

export const UI_BENEFITS_SOURCE: Provenance = {
  label: DATA.meta.benefits.label,
  url: DATA.meta.benefits.url,
  citation: DATA.meta.benefits.citation,
  tier: "primary",
  verifiedOn: DATA.meta.benefits.verifiedOn,
};

export const UI_FLAGS_SOURCE: Provenance = {
  label: DATA.meta.flags.label,
  url: DATA.meta.flags.url,
  citation: DATA.meta.flags.citation,
  tier: "primary",
  verifiedOn: DATA.meta.flags.verifiedOn,
};

export function uiStateName(code: string): string {
  const c = code.toUpperCase();
  if (c === "VI") return "the U.S. Virgin Islands";
  if (c === "DC") return "the District of Columbia";
  return US_STATES[c] ?? c;
}

/** Today in the viewer's time zone, as YYYY-MM-DD. */
function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A state's row, with any announced maximum applied from the day it starts. */
export function uiRow(code: string | null | undefined, today: string = todayIso()): UiRow | null {
  if (!code) return null;
  const row = DATA.states[code.toUpperCase()] ?? null;
  if (!row?.next || today < row.next.from) return row;
  return { ...row, wbaMax: row.next.wbaMax, previousMax: row.wbaMax };
}

/** The state's own source for its maximum, once that has replaced DOL's figure. */
export function uiMaxSource(code: string | null | undefined, today?: string): Provenance | null {
  const row = uiRow(code, today);
  if (!row?.previousMax || !row.next) return null;
  return { label: row.next.label, url: row.next.url, citation: row.next.label, tier: "primary", verifiedOn: row.next.verifiedOn };
}

/** The state's own source for its severance rule, where we show that instead of DOL's summary. */
export function uiSeveranceSource(code: string | null | undefined): Provenance | null {
  const rule = uiRow(code)?.severanceRule;
  return rule ? { label: rule.label, url: rule.url, citation: rule.citation, tier: "primary", verifiedOn: rule.verifiedOn } : null;
}

export function uiStates(): string[] {
  return Object.keys(DATA.states).sort();
}

/** The DOL maximum without dependents' allowances (the lower figure where two are given). */
export function baseMaxWba(row: UiRow): number {
  return row.wbaMax[0];
}

export function maxWbaText(row: UiRow): string {
  const [low, high] = row.wbaMax;
  if (row.previousMax && row.next) {
    const from = longDate(row.next.from);
    const before = usd(row.previousMax[0]);
    return row.next.newClaimsOnly
      ? `${usd(low)} for claims filed on or after ${from} (earlier claims stay at ${before})`
      : `${usd(low)} as of ${from} (${before} before that)`;
  }
  switch (row.wbaMaxKind) {
    case "dependents":
      return `${usd(low)} (${usd(high)} with dependents' allowances)`;
    case "two_maxima":
      return `${usd(low)} or ${usd(high)} (DOL lists two maximums, depending on how your wages are counted)`;
    case "no_cap_dependents":
      return `${usd(low)}, plus dependents' allowances with no cap`;
    default:
      return usd(low);
  }
}

/** "Up to" amount = maximum weekly benefit × maximum weeks (report edge 10). */
export function maxTotalText(row: UiRow): string {
  const weeks = row.weeks[1];
  const [low, high] = row.wbaMax;
  if (high !== undefined && (row.wbaMaxKind === "dependents" || row.wbaMaxKind === "two_maxima")) {
    const suffix = row.wbaMaxKind === "dependents" ? " with dependents' allowances" : "";
    return `${usd(low * weeks)} (${usd(high * weeks)}${suffix})`;
  }
  return usd(low * weeks);
}

function withNote(note: string | undefined): string {
  return note ? `: "${expandDolAbbreviations(note)}"` : "";
}

/** Fills the severance brace of the approved sentence. */
export function severancePhrase(row: UiRow): string {
  switch (row.severance) {
    case "A":
      return `may deny benefits for the weeks it covers${withNote(row.severanceNote)}`;
    case "P":
      return `may reduce your weekly benefit${withNote(row.severanceNote)}`;
    default:
      return "is not listed as reducing benefits";
  }
}

export function noticePayText(row: UiRow): string {
  switch (row.notice) {
    case "A":
      return `it may deny benefits for the weeks it covers${withNote(row.noticeNote)}`;
    case "P":
      return `it may reduce your weekly benefit${withNote(row.noticeNote)}`;
    default:
      return "DOL's summary doesn't list it as reducing benefits";
  }
}

export function waitingWeekLine(row: UiRow): string {
  switch (row.waiting) {
    case "none":
      return "DOL's summary lists no waiting week.";
    case "paid_later":
      return `DOL's summary lists a one-week waiting period that becomes payable later${row.waitingNote ? ` (DOL: "${expandDolAbbreviations(row.waitingNote)}")` : ""}.`;
    default:
      return (
        "DOL's summary lists a one-week waiting period, which delays your first payment by a week." +
        (row.waitingWaivedForWarn ? " DOL notes the state may waive it when a layoff is subject to the federal WARN Act or the business closes." : "")
      );
  }
}

/** How vacation pay at separation is treated (DOL 2023, Table 5-20). */
export function vacationLine(row: UiRow): string {
  switch (row.vacation) {
    case "A":
      return `Vacation pay: DOL's summary says it may deny benefits for the weeks it covers${withNote(row.vacationNote)}.`;
    case "P":
      return `Vacation pay: DOL's summary says it may reduce your weekly benefit${withNote(row.vacationNote)}.`;
    case "other":
      return `Vacation pay: DOL's summary says "${expandDolAbbreviations(row.vacationNote ?? "")}".`;
    default:
      return "Vacation pay: not listed in DOL's summary as reducing benefits.";
  }
}

/**
 * Florida: weeks disqualified = floor(severance ÷ average weekly wage from that employer).
 * Colorado: weeks postponed = total additional pay ÷ usual weekly wage.
 */
export function severanceWeeksAffected(
  row: UiRow,
  opts: { severance?: number | null; weeklyWage?: number | null },
): { weeks: number; kind: "florida_weeks" | "colorado_postponement" } | null {
  if (!row.severanceFormula || !opts.severance || !opts.weeklyWage || opts.weeklyWage <= 0) return null;
  return { weeks: Math.floor(opts.severance / opts.weeklyWage), kind: row.severanceFormula };
}

/** The approved paragraph for a state (report edge 10). */
export function uiSummary(code: string, today?: string): {
  stateName: string;
  severanceSentence: string;
  noticeSentence: string;
  maxSentence: string;
  waitingLine: string;
  vacationLine: string;
  closing: string;
  flagsAsOf: string;
  filing: { label: string; url: string };
} | null {
  const row = uiRow(code, today);
  if (!row) return null;
  const stateName = uiStateName(code);
  const maxSourceLabel = row.previousMax && row.next ? row.next.shortLabel : DATA.meta.benefits.shortLabel;
  return {
    stateName,
    severanceSentence: row.severanceRule?.text ?? `In ${stateName}, DOL's summary says severance (dismissal pay) ${severancePhrase(row)}.`,
    noticeSentence: `Pay in lieu of notice is treated separately: ${noticePayText(row)}.`,
    maxSentence: `Maximum weekly benefit: ${maxWbaText(row)}, for up to ${row.weeks[1]} weeks, so up to ${maxTotalText(row)} if you qualify for the maximum (${maxSourceLabel}).`,
    waitingLine: waitingWeekLine(row),
    vacationLine: vacationLine(row),
    closing: "Report every payment when the state asks. The state decides eligibility, so file even if you received severance.",
    flagsAsOf: row.severanceRule
      ? `Severance rule: ${row.severanceRule.shortLabel}. Notice-pay rule: DOL summary as of January 2023, the latest DOL has published.`
      : "Severance and notice-pay rules: DOL summary as of January 2023, the latest DOL has published.",
    filing: { label: DATA.meta.filing.label, url: DATA.meta.filing.url },
  };
}
