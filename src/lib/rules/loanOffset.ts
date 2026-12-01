/**
 * 401(k)/403(b) loan offset rollover deadline (edge 1).
 * A qualified plan loan offset (QPLO: offset because employment ended, within 12 months
 * of severance) can be rolled over until the tax-return due date, including extensions,
 * for the year of the offset (26 U.S.C. 402(c)(3)(C)). Other offsets keep the 60-day rule,
 * and cash actually received has its own 60 days.
 */

import { addDays, addMonthsClamped } from "@/lib/deadlines/dates";
import { returnDueDates } from "./tax";

export type LoanOffsetInputs = {
  separation: Date | null;
  /** From the plan's offset notice or Form 1099-R, if known. */
  offsetDate?: Date | null;
  /** "other" when the offset isn't tied to the job ending. Unknown counts as "separation". */
  offsetReason?: "separation" | "other" | null;
  /** The plan's stated cure period, used to estimate an unknown offset date. */
  curePeriodDays?: number | null;
  cashReceivedDate?: Date | null;
};

export type LoanOffsetResult = {
  kind: "qplo" | "sixty_day";
  offsetDate: Date;
  offsetEstimated: boolean;
  offsetYear: number;
  dueDate: Date;
  /** The extended return date, for QPLOs. */
  extendedDueDate: Date | null;
  /** False while the due date is calendar-computed rather than published by the IRS. */
  duePublished: boolean;
  /** Received date + 60 days, when the user received cash from the plan. */
  cashDue: Date | null;
};

export function loanOffsetDeadline(inputs: LoanOffsetInputs): LoanOffsetResult | null {
  const { separation } = inputs;
  if (!separation && !inputs.offsetDate) return null;

  // An unknown offset date is estimated as separation + the plan's cure period (or the
  // separation date itself, the earliest it can be), and labeled an estimate.
  const offsetEstimated = !inputs.offsetDate;
  const offsetDate = inputs.offsetDate ?? addDays(separation!, Math.max(0, Math.round(inputs.curePeriodDays ?? 0)));
  const offsetYear = offsetDate.getUTCFullYear();
  const cashDue = inputs.cashReceivedDate ? addDays(inputs.cashReceivedDate, 60) : null;

  const withinTwelveMonths = separation ? offsetDate.getTime() <= addMonthsClamped(separation, 12).getTime() : false;
  const dueToSeparation = inputs.offsetReason !== "other";

  if (dueToSeparation && withinTwelveMonths) {
    const due = returnDueDates(offsetYear);
    return {
      kind: "qplo",
      offsetDate,
      offsetEstimated,
      offsetYear,
      dueDate: due.date,
      extendedDueDate: due.extended,
      duePublished: due.published,
      cashDue,
    };
  }
  return {
    kind: "sixty_day",
    offsetDate,
    offsetEstimated,
    offsetYear,
    dueDate: addDays(offsetDate, 60),
    extendedDueDate: null,
    duePublished: true,
    cashDue,
  };
}
