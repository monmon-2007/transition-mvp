/**
 * How long savings last after a layoff. Plain arithmetic on what the visitor enters: no tax,
 * interest or price changes. The in-app runway (src/lib/runway.ts) works from the intake instead.
 */

import { addDays, addMonthsClamped, calendarDate, toISODate } from "@/lib/deadlines/dates";
import { monthLabel } from "../format";

const WEEKS_PER_MONTH = 52 / 12;
/** Past this, the answer is "more than 10 years": the inputs can't be trusted that far out. */
const HORIZON_MONTHS = 120;

export type RunwayInput = {
  savings: number;
  /** Still to come, after taxes. Counted as available from the start. */
  severance?: number | null;
  monthlySpending: number;
  otherMonthlyIncome?: number | null;
  weeklyBenefit?: number | null;
  benefitWeeks?: number | null;
};

/** Months until the money runs out; null when income covers the spending and it never does. */
export function runwayMonths(input: RunwayInput): number | null {
  const cash = Math.max(0, input.savings) + Math.max(0, input.severance ?? 0);
  const gap = input.monthlySpending - Math.max(0, input.otherMonthlyIncome ?? 0);
  const benefit = Math.max(0, input.weeklyBenefit ?? 0) * WEEKS_PER_MONTH;
  const benefitMonths = benefit > 0 ? Math.max(0, input.benefitWeeks ?? 0) / WEEKS_PER_MONTH : 0;

  const gapWithBenefit = gap - benefit;
  if (gapWithBenefit > 0 && cash / gapWithBenefit <= benefitMonths) return cash / gapWithBenefit;
  if (gap <= 0) return null;
  // Benefits can exceed the gap, in which case savings grow until they end.
  return benefitMonths + (cash - gapWithBenefit * benefitMonths) / gap;
}

export type RunwayScenario = { label: string; months: number | null };

/** The same numbers with one thing changed, so people can see what moves the answer. */
export function runwayScenarios(input: RunwayInput): RunwayScenario[] {
  const scenarios: RunwayScenario[] = [
    { label: "Spend 10% less", months: runwayMonths({ ...input, monthlySpending: input.monthlySpending * 0.9 }) },
    { label: "Spend 20% less", months: runwayMonths({ ...input, monthlySpending: input.monthlySpending * 0.8 }) },
  ];
  if (input.weeklyBenefit && input.benefitWeeks) scenarios.push({ label: "No unemployment benefits", months: runwayMonths({ ...input, weeklyBenefit: null }) });
  if (input.severance) scenarios.push({ label: "No severance", months: runwayMonths({ ...input, severance: null }) });
  return scenarios;
}

/** Rounded down, so the answer never promises more time than the numbers give. */
export function monthsText(months: number | null): string {
  if (months === null) return "Doesn't run out";
  if (months > HORIZON_MONTHS) return "More than 10 years";
  if (months < 1) return "Less than 1 month";
  const n = Math.floor(months * 10 + 1e-9) / 10;
  return `About ${n} ${n === 1 ? "month" : "months"}`;
}

/** The month the money runs out, such as "August 2027", or null when there's none worth naming. */
export function runsOutMonth(months: number | null, today: Date): string | null {
  if (months === null || months > HORIZON_MONTHS) return null;
  const whole = Math.floor(months + 1e-9);
  const partDays = Math.floor(Math.max(0, months - whole) * 30);
  return monthLabel(toISODate(addDays(addMonthsClamped(calendarDate(today), whole), partDays)).slice(0, 7));
}
