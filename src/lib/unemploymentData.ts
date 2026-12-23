/**
 * Unemployment benefit estimate for the runway calculator.
 *
 * Figures come from DOL's Significant Provisions of State UI Laws (July 2026) via
 * src/lib/rules/unemployment.ts. Where we keep a simple replacement-rate formula, the
 * estimate is capped at DOL's maximum; elsewhere we show DOL's minimum-to-maximum range
 * and send people to the state. The state decides eligibility and amounts.
 */

import { baseMaxWba, uiRow, uiStateName, uiStates } from "@/lib/rules/unemployment";
import { usd } from "@/lib/rules/format";

/** Rough share of prior weekly wages replaced, for states where we keep a formula. */
const REPLACEMENT_RATES: Record<string, number> = {
  AL: 0.33, AZ: 0.33, CA: 0.45, CO: 0.55, CT: 0.5, DC: 0.5, FL: 0.25, GA: 0.33, HI: 0.55, IL: 0.47, MA: 0.55, MD: 0.38,
  MI: 0.33, MN: 0.5, NC: 0.3, NJ: 0.55, NY: 0.4, OH: 0.45, OR: 0.55, PA: 0.45, TX: 0.4, VA: 0.33, WA: 0.55,
};

export type UIEstimate = {
  state: string;
  stateName: string;
  /** Formula estimate capped at DOL's maximum (without dependents); null where we only show DOL's range. */
  weeklyBenefit: number | null;
  /** DOL's minimum and maximum weekly benefit (without dependents' allowances). */
  weeklyRange: [number, number];
  minWeeks: number;
  maxWeeks: number;
  /** weeklyBenefit × maxWeeks, if you qualify for the full duration. */
  totalBenefit: number | null;
  monthlyEquivalent: number | null;
  waiting: "unpaid" | "none" | "paid_later";
  note: string;
};

export function estimateUnemployment(stateCode: string, annualSalary: number | null | undefined): UIEstimate | null {
  const code = stateCode.toUpperCase();
  const row = uiRow(code);
  if (!row) return null;
  const max = baseMaxWba(row);
  const rate = REPLACEMENT_RATES[code];
  const weeklyBenefit = rate && annualSalary && annualSalary > 0 ? Math.min(Math.round((annualSalary / 52) * rate), max) : null;
  const maxWeeks = row.weeks[1];
  const note =
    weeklyBenefit !== null
      ? `Estimate: about ${Math.round(rate * 100)}% of your prior weekly wage, capped at the state maximum of ${usd(max)} a week. Your state's formula decides the real amount.`
      : `We don't estimate ${uiStateName(code)}'s formula yet. Weekly benefits run from ${usd(row.wbaMin[0])} to ${usd(max)}; your state's calculator gives your figure.`;
  return {
    state: code,
    stateName: uiStateName(code),
    weeklyBenefit,
    weeklyRange: [row.wbaMin[0], max],
    minWeeks: row.weeks[0],
    maxWeeks,
    totalBenefit: weeklyBenefit !== null ? weeklyBenefit * maxWeeks : null,
    monthlyEquivalent: weeklyBenefit !== null ? Math.round((weeklyBenefit * 52) / 12) : null,
    waiting: row.waiting,
    note,
  };
}

export const STATE_OPTIONS = uiStates()
  .map((code) => ({ value: code, label: uiStateName(code).replace(/^the /, "") }))
  .sort((a, b) => a.label.localeCompare(b.label));
