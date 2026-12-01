/**
 * Stock option card math (edge 13): arithmetic and dates only. No recommendation,
 * no valuation, no tax estimate. The ISO date and the plan deadline are kept apart
 * because "3 months" and "90 days" can differ by a day or two.
 */

import { addDays, addMonthsClamped, addYearsClamped, earlier } from "@/lib/deadlines/dates";

export type OptionKind = "iso" | "nso" | "unsure";
export type PlanPeriodUnit = "days" | "months" | "years";

export type OptionGrant = {
  id: string;
  kind: OptionKind;
  vestedShares: number | null;
  strike: number | null;
  /** Optional value per share the user entered, with its "as of" date. */
  value?: number | null;
  valueAsOf?: string | null;
  /** Post-termination exercise period from the user's documents, in the document's own unit. */
  period?: { amount: number; unit: PlanPeriodUnit } | null;
  /** Where the period came from, e.g. "your stock option agreement, Section 6(b)". */
  periodSource?: string | null;
};

/** Plan deadline: separation + the period in the document's own unit; unknown = 90 days, an estimate. */
export function planDeadline(separation: Date, period?: { amount: number; unit: PlanPeriodUnit } | null): { date: Date; estimated: boolean } {
  if (!period || !(period.amount > 0)) return { date: addDays(separation, 90), estimated: true };
  switch (period.unit) {
    case "days":
      return { date: addDays(separation, Math.round(period.amount)), estimated: false };
    case "months":
      return { date: addMonthsClamped(separation, Math.round(period.amount)), estimated: false };
    case "years":
      return { date: addYearsClamped(separation, Math.round(period.amount)), estimated: false };
  }
}

/**
 * ISO tax-treatment date (26 U.S.C. 422(a)(2)): the earlier of separation + 3 calendar
 * months (clamped to month-end) and separation + 90 days.
 * Separation 31 Jan 2027 -> 30 Apr 2027 (the 90-day date is 1 May 2027).
 */
export function isoTaxDate(separation: Date): Date {
  return earlier(addMonthsClamped(separation, 3), addDays(separation, 90))!;
}

export type GrantResult = {
  grant: OptionGrant;
  cost: number | null;
  spread: number | null;
  underwater: boolean;
  planDate: Date;
  planEstimated: boolean;
  /** Only for ISO or "not sure" grants. */
  isoDate: Date | null;
  /** "plan_later": ISOs exercised after the ISO date are generally taxed like NSOs. */
  planVsIso: "plan_later" | "plan_controls" | null;
};

export function analyzeGrant(grant: OptionGrant, separation: Date): GrantResult {
  const shares = grant.vestedShares ?? null;
  const strike = grant.strike ?? null;
  const cost = shares !== null && strike !== null ? shares * strike : null;
  const hasValue = typeof grant.value === "number" && grant.value >= 0;
  const spread = hasValue && shares !== null && strike !== null ? Math.max(0, grant.value! - strike) * shares : null;
  const underwater = hasValue && strike !== null ? grant.value! < strike : false;
  const { date: planDate, estimated: planEstimated } = planDeadline(separation, grant.period);
  const isoDate = grant.kind === "nso" ? null : isoTaxDate(separation);
  const planVsIso = isoDate ? (planDate.getTime() > isoDate.getTime() ? "plan_later" : "plan_controls") : null;
  return { grant, cost, spread, underwater, planDate, planEstimated, isoDate, planVsIso };
}

export function analyzeGrants(grants: OptionGrant[], separation: Date): {
  grants: GrantResult[];
  totalCost: number | null;
  totalSpread: number | null;
  earliestPlanDate: Date | null;
  isoDate: Date | null;
} {
  const results = grants.map((g) => analyzeGrant(g, separation));
  const costs = results.map((r) => r.cost).filter((c): c is number => c !== null);
  const spreads = results.map((r) => r.spread).filter((s): s is number => s !== null);
  const earliestPlanDate = results.reduce<Date | null>((min, r) => earlier(min, r.planDate), null);
  const isoDate = results.find((r) => r.isoDate)?.isoDate ?? null;
  return {
    grants: results,
    totalCost: costs.length ? costs.reduce((a, b) => a + b, 0) : null,
    totalSpread: spreads.length ? spreads.reduce((a, b) => a + b, 0) : null,
    earliestPlanDate,
    isoDate,
  };
}
