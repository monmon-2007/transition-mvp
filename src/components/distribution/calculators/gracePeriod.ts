/**
 * Grace-period calculator for H-1B, H-1B1, L-1, O-1, TN, E-1, E-2 and E-3 workers (report
 * edge 18): the engine's rule, the earlier of 60 days after the last day of employment and
 * the end of the authorized stay. Shows the DHS proposal beside it; never advice.
 */

import { computeDeadlines, type DeadlineItem } from "@/lib/deadlines";
import { addDays, toISODate } from "@/lib/deadlines/dates";
import { isoToDate } from "./items";

export const GRACE_CLASSIFICATIONS = ["H-1B", "H-1B1", "L-1", "O-1", "TN", "E-3", "E-1", "E-2"] as const;
export type GraceClassification = (typeof GRACE_CLASSIFICATIONS)[number];

export type GraceInput = {
  classification: GraceClassification | null;
  lastDay: string | null;
  stayEnd?: string | null;
};

export type GraceResult = {
  item: DeadlineItem | null;
  end: string | null;
  sixtyDays: string | null;
  /** The authorized stay ends before the 60 days do. */
  limitedByStay: boolean;
  errors: string[];
};

export function computeGracePeriod(input: GraceInput, today: Date = new Date()): GraceResult {
  const lastDay = isoToDate(input.lastDay);
  if (!lastDay || !input.classification) return { item: null, end: null, sixtyDays: null, limitedByStay: false, errors: [] };
  const stayEnd = isoToDate(input.stayEnd);
  const errors: string[] = [];
  if (stayEnd && stayEnd.getTime() < lastDay.getTime()) {
    errors.push("The authorized stay you entered ends before your last day of employment. Check the date on your I-94.");
  }
  const item =
    computeDeadlines(
      { terminationDate: input.lastDay, visaType: input.classification, authorizedStayEnd: input.stayEnd ?? null, releaseRequired: false },
      today,
    ).find((i) => i.id === "immigration-grace-period") ?? null;
  const sixty = addDays(lastDay, 60);
  return {
    item,
    end: item?.dueDate ?? null,
    sixtyDays: toISODate(sixty),
    limitedByStay: !!stayEnd && stayEnd.getTime() < sixty.getTime(),
    errors,
  };
}
