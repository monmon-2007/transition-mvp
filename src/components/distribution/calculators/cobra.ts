/**
 * COBRA deadline calculator (report edge 18). The engine's COBRA and Marketplace rules,
 * plus what only a standalone calculator asks for: the election-notice date (the 60 days
 * run from the later of losing coverage and the notice), the chosen election date (first
 * premium 45 days later) and the 18-month maximum.
 */

import { computeDeadlines, SOURCES, type DeadlineItem } from "@/lib/deadlines";
import { addDays, addMonthsClamped, formatLongDate, later } from "@/lib/deadlines/dates";
import { isoToDate, redate, sortItems } from "./items";

export type CobraInput = {
  /** Last day of job-based coverage. */
  coverageEnd: string | null;
  /** Day the COBRA election notice was given (optional). */
  noticeDate?: string | null;
  /** Day the user elects or plans to elect COBRA (optional). */
  electionDate?: string | null;
};

export type CobraResult = {
  items: DeadlineItem[];
  /** ISO dates for summaries and the share text. */
  electionDeadline: string | null;
  firstPaymentDue: string | null;
  /** First payment if electing on the last possible day. */
  latestFirstPayment: string | null;
  maximumEnd: string | null;
  marketplaceDeadline: string | null;
  errors: string[];
};

const EMPTY: CobraResult = {
  items: [],
  electionDeadline: null,
  firstPaymentDue: null,
  latestFirstPayment: null,
  maximumEnd: null,
  marketplaceDeadline: null,
  errors: [],
};

/** 18 months of coverage starting the day after job-based coverage ends. */
export function cobraMaximumEnd(coverageEnd: Date): Date {
  return addDays(addMonthsClamped(addDays(coverageEnd, 1), 18), -1);
}

export function computeCobra(input: CobraInput, today: Date = new Date()): CobraResult {
  const coverageEnd = isoToDate(input.coverageEnd);
  if (!coverageEnd) return EMPTY;
  const notice = isoToDate(input.noticeDate);
  const election = isoToDate(input.electionDate);
  const errors: string[] = [];

  const base = computeDeadlines({ healthCoverageEnds: input.coverageEnd, releaseRequired: false }, today);
  const marketplace = base.find((i) => i.id === "health-marketplace");
  const baseElection = base.find((i) => i.id === "health-cobra-election");
  const basePayment = base.find((i) => i.id === "health-cobra-payment");
  if (!marketplace || !baseElection || !basePayment) return { ...EMPTY, errors: ["The COBRA rules couldn't be applied to that date."] };

  const coverageText = formatLongDate(coverageEnd);
  const coverageInput = `Last day of coverage: ${coverageText}`;
  const start = later(coverageEnd, notice)!;
  const electionDue = addDays(start, 60);

  const electionItem = notice
    ? redate(baseElection, electionDue, today, {
        title: "Last day to elect COBRA (the legal minimum)",
        basis: "calculated",
        howCalculated:
          `You have at least 60 days to elect COBRA, counted from the later of the day your coverage ends (${coverageText}) ` +
          `and the day you're given the election notice (${formatLongDate(notice)}). We counted 60 days from ${formatLongDate(start)}. ` +
          "Your plan can allow more time; if your notice gives a later date, that date applies.",
        inputsUsed: [coverageInput, `Election notice given: ${formatLongDate(notice)}`],
      })
    : baseElection;

  let paymentItem: DeadlineItem;
  let firstPaymentDue: Date | null = null;
  if (election && election.getTime() > electionDue.getTime()) {
    errors.push(`The day you entered for electing is after the election deadline (${formatLongDate(electionDue)}).`);
  }
  if (election) {
    firstPaymentDue = addDays(election, 45);
    paymentItem = redate(basePayment, firstPaymentDue, today, {
      title: "First COBRA payment due",
      basis: "calculated",
      ruleLabel: "the 45-day first-payment rule",
      appliesIf: undefined,
      howCalculated:
        `The first premium is due 45 days after the day you elect (${formatLongDate(election)}). ` +
        "It covers the months back to when your coverage ended, so it can be more than one month's premium. " +
        "After that, each monthly payment generally has a 30-day grace period.",
      inputsUsed: [`Day you elect: ${formatLongDate(election)}`],
      source: { ...SOURCES.cobra, citation: "29 U.S.C. § 1162(3); 26 C.F.R. § 54.4980B-8" },
    });
  } else {
    paymentItem = redate(basePayment, null, today, {
      howCalculated: `${basePayment.howCalculated} If you elect on the last day (${formatLongDate(electionDue)}), the first payment would be due by ${formatLongDate(addDays(electionDue, 45))}.`,
    });
  }

  const maxEnd = cobraMaximumEnd(coverageEnd);
  const maximumItem = redate(baseElection, maxEnd, today, {
    id: "health-cobra-maximum",
    title: "COBRA can last until about",
    basis: "estimated",
    ruleLabel: "the 18-month COBRA maximum after a job loss",
    howCalculated:
      `After a job loss, COBRA generally lasts up to 18 months. We counted 18 months of coverage starting the day after your coverage ended (${coverageText}). ` +
      "Plans that count from your last day of work end earlier. A disability determination can extend it to 29 months, and a second qualifying event can extend it to 36 months for family members.",
    whatToDo: "Know what will replace COBRA before this date.",
    confirm: "Your COBRA election notice states the maximum coverage period.",
    appliesIf: undefined,
    notice: undefined,
    inputsUsed: [coverageInput],
    source: { ...SOURCES.cobra, citation: "29 U.S.C. § 1162(2)(A)" },
  });

  return {
    items: sortItems([electionItem, paymentItem, maximumItem, marketplace]),
    electionDeadline: electionItem.dueDate,
    firstPaymentDue: firstPaymentDue ? paymentItem.dueDate : null,
    latestFirstPayment: addDays(electionDue, 45).toISOString().slice(0, 10),
    maximumEnd: maximumItem.dueDate,
    marketplaceDeadline: marketplace.dueDate,
    errors,
  };
}
