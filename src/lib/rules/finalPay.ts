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

/** How an involuntary separation happened. Only some states (Connecticut) treat the two differently. */
export type SeparationReason = "layoff" | "discharge";

type ReasonRow = { rule: FinalPayRule; ruleText: string; citation: string };

/**
 * When final pay is due if the person quits. "stated": the source says quitting has the same
 * deadline. "one_rule": the source sets one deadline whenever employment ends (or the state has
 * no final-pay rule at all) and doesn't mention quitting. No `quit` at all: not checked.
 */
type QuitRow = { same: "stated" | "one_rule" } | { ruleText: string; citation: string; sourceLabel?: string; sourceUrl?: string };

type Row = {
  rule: FinalPayRule;
  ruleText: string;
  layoff?: ReasonRow;
  discharge?: ReasonRow;
  quit?: QuitRow;
  /** How far back a wage claim can go, or how long someone has to file. */
  claimNote?: string;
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
  /** Without it, a state with separate rules shows the earlier date. */
  reason?: SeparationReason | null;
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
  claimNote: string | null;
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
export function finalPayInputsFor(state: string, reason?: SeparationReason | null): FinalPayNeed[] {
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
  return [...new Set(collect((reason && row[reason]?.rule) || row.rule))];
}

export function computeFinalPay(state: string | null | undefined, facts: FinalPayFacts): FinalPayResult | null {
  if (!state) return null;
  const code = state.toUpperCase();
  const row = DATA.states[code];
  if (!row) return null;
  const split = facts.reason ? row[facts.reason] : undefined;
  const { date, needs } = evaluateFinalPayRule(split?.rule ?? row.rule, facts);
  const provenance = finalPayProvenance(code)!;
  return {
    state: code,
    stateName: US_STATES[code] ?? code,
    ruleText: split?.ruleText ?? row.ruleText,
    date,
    needs,
    includesVacation: row.includesVacation === true,
    provenance: split ? { ...provenance, citation: split.citation } : provenance,
    wageClaim: row.wageClaimUrl
      ? { label: row.wageClaimLabel ?? "your state labor department", url: row.wageClaimUrl }
      : { label: DATA.meta.wageClaimDirectory.label, url: DATA.meta.wageClaimDirectory.url },
    claimNote: row.claimNote ?? null,
    penaltyNote: row.penaltyNote ?? null,
    // The row's note explains the unsplit rule ("we show the earlier date"), so it goes once we know.
    note: split ? null : (row.note ?? null),
  };
}

/** Whether being laid off and being fired have different deadlines here, so forms should ask. */
export function finalPayReasonMatters(state: string): boolean {
  const row = DATA.states[state.toUpperCase()];
  return !!row?.layoff && !!row?.discharge;
}

export type FinalPayCase = { ruleText: string; citation: string };
export type FinalPayCases = {
  laidOff: FinalPayCase;
  fired: FinalPayCase;
  /** Laid off and fired share one deadline. */
  sameInvoluntary: boolean;
  /** null: we haven't checked this state's rule for quitting against an official source. */
  quit: (FinalPayCase & { same: "stated" | "one_rule" | null; sourceLabel?: string; sourceUrl?: string }) | null;
};

/** The deadline for each way a job ends, for the public state pages. */
export function finalPayCases(state: string): FinalPayCases | null {
  const code = state.toUpperCase();
  const row = DATA.states[code];
  if (!row) return null;
  const base: FinalPayCase = { ruleText: row.ruleText, citation: finalPayProvenance(code)!.citation };
  const pick = (r: ReasonRow | undefined): FinalPayCase => (r ? { ruleText: r.ruleText, citation: r.citation } : base);
  const quit = !row.quit
    ? null
    : "same" in row.quit
      ? { ...base, same: row.quit.same }
      : { ...row.quit, same: null };
  return { laidOff: pick(row.layoff), fired: pick(row.discharge), sameInvoluntary: !finalPayReasonMatters(code), quit };
}

/** One plain answer per state: the involuntary deadline, then quitting if we've checked it. */
export function finalPaySummary(state: string): { involuntary: string; quit: string | null } | null {
  const cases = finalPayCases(state);
  if (!cases) return null;
  const name = US_STATES[state.toUpperCase()] ?? state;
  const where = name === "District of Columbia" ? "the District of Columbia" : name;
  const involuntary = cases.sameInvoluntary
    ? `If you're laid off or fired in ${where}, your final paycheck is generally due ${cases.laidOff.ruleText}.`
    : `If you're fired in ${where}, your final paycheck is generally due ${cases.fired.ruleText}. If you're laid off, it's due ${cases.laidOff.ruleText}.`;
  if (!cases.quit) return { involuntary, quit: null };
  const quit =
    cases.quit.same === "stated"
      ? "The same deadline applies if you quit."
      : cases.quit.same === "one_rule"
        ? "We found no separate deadline for quitting."
        : !cases.sameInvoluntary && cases.quit.ruleText === cases.laidOff.ruleText
          ? "If you quit, the deadline is the same as for a layoff."
          : `If you quit, it's generally due ${cases.quit.ruleText}.`;
  return { involuntary, quit };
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
