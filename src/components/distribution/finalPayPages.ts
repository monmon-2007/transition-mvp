/** Titles, descriptions and the worked example for the public final-paycheck pages. */

import { computeFinalPay, finalPayReasonMatters, finalPaySummary } from "@/lib/rules/finalPay";
import { toISODate } from "@/lib/deadlines/dates";
import { US_STATES } from "@/lib/usStates";
import { longDateText } from "./format";

/** When these pages' content last changed, for the sitemap. Move it when the copy or the data changes. */
export const FINAL_PAY_PAGES_UPDATED = "2026-12-31";

/** People search "<state> final paycheck law", so the title and H1 say that. */
export function finalPayTitle(state: string): string {
  return `${US_STATES[state]} final paycheck law: when it's due`;
}

/** The answer itself, cut to what Google shows (about 160 characters). */
export function finalPayDescription(state: string): string {
  const s = finalPaySummary(state)!;
  const parts = [s.involuntary, s.quit, "Work out your date, free."].filter((p): p is string => !!p);
  let out = parts[0];
  for (const p of parts.slice(1)) if (out.length + 1 + p.length <= 160) out += ` ${p}`;
  return out;
}

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const EXAMPLE = { lastDay: "2027-01-14", nextPayday: "2027-01-22", asked: "2027-01-15" };

export type FinalPayExample = { given: string; results: { label: string; iso: string }[] };

/** One worked example per state, computed with the same rules as the calculator. */
export function finalPayExample(state: string): FinalPayExample {
  const facts = { lastDay: day(EXAMPLE.lastDay), nextPayday: day(EXAMPLE.nextPayday), payPeriodEnd: day(EXAMPLE.asked), demandDate: day(EXAMPLE.asked) };
  const due = (reason?: "layoff" | "discharge") => toISODate(computeFinalPay(state, { ...facts, reason })!.date!);
  const usesDemand = computeFinalPay(state, { ...facts, demandDate: null })!.date === null;
  return {
    given: `Your last day is ${longDateText(EXAMPLE.lastDay)}, and your employer's next regular payday is ${longDateText(EXAMPLE.nextPayday)}.${
      usesDemand ? ` You ask for your pay in writing on ${longDateText(EXAMPLE.asked)}.` : ""
    }`,
    results: finalPayReasonMatters(state)
      ? [
          { label: "If you were fired", iso: due("discharge") },
          { label: "If you were laid off", iso: due("layoff") },
        ]
      : [{ label: "Final pay is due", iso: due() }],
  };
}
