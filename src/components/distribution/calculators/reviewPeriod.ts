/**
 * Severance review-period calculator (report edge 18), from the engine's OWBPA rule:
 * 21 days (individual) or 45 days (group program) from receiving the final offer, then
 * 7 days to revoke after signing. Workers under 40 aren't covered by these periods.
 */

import { computeDeadlines, type DeadlineChecklist, type DeadlineItem } from "@/lib/deadlines";
import { addDays, formatLongDate } from "@/lib/deadlines/dates";
import { isoToDate, redate, sortItems } from "./items";

export type Program = "individual" | "group";
export type YesNo = "yes" | "no";

export type ReviewInput = {
  received: string | null;
  program: Program | null;
  age40: YesNo | null;
  signed?: string | null;
};

export type ReviewResult = {
  /** false: under 40, OWBPA periods don't apply. null: not enough answers yet. */
  applies: boolean | null;
  items: DeadlineItem[];
  checklist: DeadlineChecklist | null;
  reviewEnds: string | null;
  revokeBy: string | null;
  signedEarly: boolean;
  errors: string[];
};

const NONE: ReviewResult = { applies: null, items: [], checklist: null, reviewEnds: null, revokeBy: null, signedEarly: false, errors: [] };

export function computeReviewPeriod(input: ReviewInput, today: Date = new Date()): ReviewResult {
  const received = isoToDate(input.received);
  if (!received || !input.program || !input.age40) return NONE;
  if (input.age40 === "no") return { ...NONE, applies: false };

  const engine = computeDeadlines(
    {
      terminationDate: input.received,
      severanceReceivedDate: input.received,
      releaseRequired: true,
      age40Plus: true,
      groupLayoff: input.program === "group",
    },
    today,
  );
  const review = engine.find((i) => i.id === "severance-review-period");
  const revocation = engine.find((i) => i.id === "severance-revocation");
  if (!review || !revocation) return { ...NONE, applies: true, errors: ["The review-period rule couldn't be applied to that date."] };

  const errors: string[] = [];
  const signed = isoToDate(input.signed);
  let revokeItem = revocation;
  let signedEarly = false;
  if (signed && signed.getTime() < received.getTime()) {
    errors.push("The signing date is before the day you received the agreement. Check both dates.");
  } else if (signed) {
    signedEarly = !!review.dueDate && signed.getTime() < isoToDate(review.dueDate)!.getTime();
    revokeItem = redate(revocation, addDays(signed, 7), today, {
      title: "Last day to revoke your signature",
      basis: "calculated",
      ruleLabel: "the 7-day revocation period",
      howCalculated:
        `For workers 40 and older, federal law gives at least 7 days after signing a release of age claims to revoke it, and the agreement can't take effect until that period ends. ` +
        `We counted 7 days from the day you signed (${formatLongDate(signed)}). This period can't be shortened.` +
        (signedEarly ? " You signed before the review period ended; signing early is allowed when it's your own choice, and the 7 days still apply." : ""),
      inputsUsed: [`Signed: ${formatLongDate(signed)}`],
      source: { ...revocation.source, citation: "29 U.S.C. § 626(f)(1)(G); 29 C.F.R. § 1625.22(e)(6)" },
    });
  }

  return {
    applies: true,
    items: sortItems([review, revokeItem]),
    checklist: review.checklist ?? null,
    reviewEnds: review.dueDate,
    revokeBy: revokeItem.dueDate,
    signedEarly,
    errors,
  };
}
