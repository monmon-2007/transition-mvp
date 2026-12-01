/**
 * Final-paycheck deadlines after an involuntary separation (edge 21).
 * Data: src/data/rules/state_final_pay.json. Never shifts weekends unless the rule says so;
 * where two readings exist we show the earlier date, as "on or before".
 */

import data from "@/data/rules/state_final_pay.json";
import { US_STATES } from "@/lib/usStates";
import { addDays, addWorkingDays, formatLongDate, nextBusinessDay } from "@/lib/deadlines/dates";
import type { Provenance, Tier } from "./provenance";

export type FinalPayRule =
  | { type: "immediate" }
  | { type: "no_state_law" }
  | { type: "next_regular_payday" }
  | { type: "next_business_day" }
  | { type: "end_of_pay_period" }
  | { type: "calendar_days" | "working_days" | "hours" | "hours_after_demand" | "days_after_demand"; n: number }
  | { type: "earlier_of" | "later_of"; of: FinalPayRule[] };

type Row = {
  rule: FinalPayRule;
  ruleText: string;
  includesVacation?: boolean;
  source?: "paycor";
  tier?: Tier;
  vendor?: string;
  citation?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  verifiedOn?: string;
  wageClaimLabel?: string;
  wageClaimUrl?: string;
  penaltyNote?: string;
  note?: string;
};

type SharedSource = { label: string; url: string; vendor: string; tier: Tier; verifiedOn: string };

const DATA = data as unknown as {
  meta: {
    sources: Record<string, SharedSource>;
    wageClaimDirectory: { label: string; url: string; verifiedOn: string };
    federal: { label: string; url: string; note: string };
  };
  states: Record<string, Row>;
};

export type FinalPayNeed = "nextPayday" | "payPeriodEnd" | "demandDate";

export const FINAL_PAY_NEED_LABEL: Record<FinalPayNeed, string> = {
  nextPayday: "your employer's next regular payday",
  payPeriodEnd: "the last day of the pay period you were in when your job ended",
  demandDate: "the date you asked in writing for your final pay",
};

export type FinalPayFacts = {
  lastDay: Date;
  nextPayday?: Date | null;
  payPeriodEnd?: Date | null;
  demandDate?: Date | null;
};

export type FinalPayResult = {
  state: string;
  stateName: string;
  ruleText: string;
  /** On-or-before date, or null when an input we need is missing. */
  date: Date | null;
  /** Inputs that would date (or tighten) the deadline. */
  needs: FinalPayNeed[];
  includesVacation: boolean;
  provenance: Provenance;
  wageClaim: { label: string; url: string };
  penaltyNote: string | null;
  note: string | null;
};

export function finalPayStates(): string[] {
  return Object.keys(DATA.states).sort();
}

export function finalPayProvenance(state: string): Provenance | null {
  const row = DATA.states[state.toUpperCase()];
  if (!row) return null;
  const name = US_STATES[state.toUpperCase()] ?? state;
  if (row.source) {
    const shared = DATA.meta.sources[row.source];
    return {
      label: shared.label,
      url: shared.url,
      citation: `${name} wage-payment law (not yet verified against the statute)`,
      tier: shared.tier,
      verifiedOn: shared.verifiedOn,
      vendor: shared.vendor,
    };
  }
  return {
    label: row.sourceLabel ?? name,
    url: row.sourceUrl ?? "",
    citation: row.citation ?? `${name} wage-payment law`,
    tier: row.tier ?? "secondary",
    verifiedOn: row.verifiedOn ?? DATA.meta.wageClaimDirectory.verifiedOn,
    vendor: row.vendor ?? null,
  };
}

/** Every verifiedOn date in the table, for the site-wide "rules last checked" date. */
export function finalPayVerifiedDates(): string[] {
  return finalPayStates().map((s) => finalPayProvenance(s)!.verifiedOn);
}

function onOrAfter(d: Date | null | undefined, from: Date): d is Date {
  return !!d && d.getTime() >= from.getTime();
}

export function evaluateFinalPayRule(rule: FinalPayRule, facts: FinalPayFacts): { date: Date | null; needs: FinalPayNeed[] } {
  const { lastDay } = facts;
  switch (rule.type) {
    case "immediate":
      return { date: lastDay, needs: [] };
    case "calendar_days":
      return { date: addDays(lastDay, rule.n), needs: [] };
    case "working_days":
      return { date: addWorkingDays(lastDay, rule.n), needs: [] };
    case "hours":
      return { date: addDays(lastDay, Math.floor(rule.n / 24)), needs: [] };
    case "next_business_day":
      return { date: nextBusinessDay(lastDay), needs: [] };
    case "next_regular_payday":
    case "no_state_law":
      return onOrAfter(facts.nextPayday, lastDay) ? { date: facts.nextPayday, needs: [] } : { date: null, needs: ["nextPayday"] };
    case "end_of_pay_period":
      return onOrAfter(facts.payPeriodEnd, lastDay) ? { date: facts.payPeriodEnd, needs: [] } : { date: null, needs: ["payPeriodEnd"] };
    case "hours_after_demand":
      return facts.demandDate ? { date: addDays(facts.demandDate, Math.floor(rule.n / 24)), needs: [] } : { date: null, needs: ["demandDate"] };
    case "days_after_demand":
      return facts.demandDate ? { date: addDays(facts.demandDate, rule.n), needs: [] } : { date: null, needs: ["demandDate"] };
    case "earlier_of": {
      // Any known part is a valid "on or before" bound for an earlier-of rule.
      const parts = rule.of.map((r) => evaluateFinalPayRule(r, facts));
      const known = parts.map((p) => p.date).filter((d): d is Date => d !== null);
      const needs = [...new Set(parts.filter((p) => p.date === null).flatMap((p) => p.needs))];
      if (known.length === 0) return { date: null, needs };
      return { date: known.reduce((a, b) => (a.getTime() <= b.getTime() ? a : b)), needs };
    }
    case "later_of": {
      // A later-of rule has no upper bound until every part is known.
      const parts = rule.of.map((r) => evaluateFinalPayRule(r, facts));
      const needs = [...new Set(parts.flatMap((p) => p.needs))];
      if (parts.some((p) => p.date === null)) return { date: null, needs };
      return { date: parts.map((p) => p.date!).reduce((a, b) => (a.getTime() >= b.getTime() ? a : b)), needs: [] };
    }
  }
}

/** Every input a state's rule can use, so forms only ask for what matters. */
export function finalPayInputsFor(state: string): FinalPayNeed[] {
  const row = DATA.states[state.toUpperCase()];
  if (!row) return [];
  const collect = (rule: FinalPayRule): FinalPayNeed[] => {
    switch (rule.type) {
      case "next_regular_payday":
      case "no_state_law":
        return ["nextPayday"];
      case "end_of_pay_period":
        return ["payPeriodEnd"];
      case "hours_after_demand":
      case "days_after_demand":
        return ["demandDate"];
      case "earlier_of":
      case "later_of":
        return rule.of.flatMap(collect);
      default:
        return [];
    }
  };
  return [...new Set(collect(row.rule))];
}

export function computeFinalPay(state: string | null | undefined, facts: FinalPayFacts): FinalPayResult | null {
  if (!state) return null;
  const code = state.toUpperCase();
  const row = DATA.states[code];
  if (!row) return null;
  const { date, needs } = evaluateFinalPayRule(row.rule, facts);
  return {
    state: code,
    stateName: US_STATES[code] ?? code,
    ruleText: row.ruleText,
    date,
    needs,
    includesVacation: row.includesVacation === true,
    provenance: finalPayProvenance(code)!,
    wageClaim: row.wageClaimUrl
      ? { label: row.wageClaimLabel ?? "your state labor department", url: row.wageClaimUrl }
      : { label: DATA.meta.wageClaimDirectory.label, url: DATA.meta.wageClaimDirectory.url },
    penaltyNote: row.penaltyNote ?? null,
    note: row.note ?? null,
  };
}

/**
 * The approved sentence (report edge 21), split so the UI can link the contact. When the
 * date is missing, the second clause asks for the input instead of showing a date.
 */
export function finalPayCopy(r: FinalPayResult): { lead: string; vacation: string | null; source: string; contactPrefix: string; penalty: string | null } {
  const lead = r.date
    ? `In ${r.stateName}, wages for an involuntary separation are generally due ${r.ruleText}; for you, on or before ${formatLongDate(r.date)}.`
    : `In ${r.stateName}, wages for an involuntary separation are generally due ${r.ruleText}. Add ${r.needs.map((n) => FINAL_PAY_NEED_LABEL[n]).join(" and ")} to see your date.`;
  return {
    lead,
    vacation: r.includesVacation ? "This includes accrued vacation." : null,
    source: `Source: ${r.provenance.citation}, last checked ${formatLongDate(new Date(`${r.provenance.verifiedOn}T00:00:00Z`))}.`,
    contactPrefix: "If it doesn't arrive, you can contact",
    penalty: r.penaltyNote,
  };
}

/** States whose final-pay rule is checked against the statute or agency page (public calculator pages). */
export function verifiedFinalPayStates(): string[] {
  return finalPayStates().filter((s) => finalPayProvenance(s)?.tier === "primary");
}

/** "NY" <-> "new-york" for public URLs. */
export function finalPayStateSlug(state: string): string {
  return (US_STATES[state.toUpperCase()] ?? state).toLowerCase().replace(/[^a-z]+/g, "-");
}

export function finalPayStateFromSlug(slug: string): string | null {
  return finalPayStates().find((s) => finalPayStateSlug(s) === slug) ?? null;
}
