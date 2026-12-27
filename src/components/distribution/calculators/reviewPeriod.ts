/**
 * Severance review-period calculator (report edge 18), from the engine's OWBPA rule:
 * 21 days (individual) or 45 days (group program) from receiving the final offer, then
 * 7 days to revoke after signing, for workers 40 and older. Under 40, New York's law gives
 * 21 days and 7 to revoke; at 40 and older the federal periods are the same or longer, so
 * they set the dates there too.
 */

import { computeDeadlines, type DeadlineChecklist, type DeadlineItem } from "@/lib/deadlines";
import { addDays, formatLongDate } from "@/lib/deadlines/dates";
import { NY_SEVERANCE, NY_SEVERANCE_APPLIES_IF, NY_SEVERANCE_BEFORE_SIGNING, NY_SEVERANCE_SOURCE, NY_SEVERANCE_STATUS } from "@/lib/rules/nySeverance";
import { isoToDate, redate, sortItems } from "./items";

export type Program = "individual" | "group";
export type YesNo = "yes" | "no";

export type ReviewInput = {
  received: string | null;
  /** Only the federal rule for workers 40 and older depends on this. */
  program: Program | null;
  age40: YesNo | null;
  /** Worked in New York State. Only changes the dates for workers under 40. */
  newYork: YesNo | null;
  signed?: string | null;
};

export type ReviewResult = {
  /** false: under 40 and outside New York, so neither rule applies. null: not enough answers yet. */
  applies: boolean | null;
  /** Which law set the dates. */
  rule: "federal" | "new-york" | null;
  /** Set when the rule itself is unsettled; shown above the dates. */
  notice: string | null;
  items: DeadlineItem[];
  checklist: DeadlineChecklist | null;
  reviewEnds: string | null;
  revokeBy: string | null;
  signedEarly: boolean;
  errors: string[];
};

const SIGNED_BEFORE_RECEIPT = "The signing date is before the day you received the agreement. Check both dates.";

const NONE: ReviewResult = { applies: null, rule: null, notice: null, items: [], checklist: null, reviewEnds: null, revokeBy: null, signedEarly: false, errors: [] };

export function computeReviewPeriod(input: ReviewInput, today: Date = new Date()): ReviewResult {
  const received = isoToDate(input.received);
  if (!received || !input.age40) return NONE;
  if (input.age40 === "no") {
    if (!input.newYork) return NONE;
    return input.newYork === "yes" ? newYorkPeriod(received, isoToDate(input.signed), today) : { ...NONE, applies: false };
  }
  if (!input.program) return NONE;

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
  if (!review || !revocation) return { ...NONE, applies: true, rule: "federal", errors: ["The review-period rule couldn't be applied to that date."] };

  const errors: string[] = [];
  const signed = isoToDate(input.signed);
  let revokeItem = revocation;
  let signedEarly = false;
  if (signed && signed.getTime() < received.getTime()) {
    errors.push(SIGNED_BEFORE_RECEIPT);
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
    rule: "federal",
    notice: null,
    items: sortItems([review, revokeItem]),
    checklist: review.checklist ?? null,
    reviewEnds: review.dueDate,
    revokeBy: revokeItem.dueDate,
    signedEarly,
    errors,
  };
}

/** Under 40 in New York: 21 calendar days to consider, 7 to revoke (N.Y. Labor Law § 215-d). */
function newYorkPeriod(received: Date, signed: Date | null, today: Date): ReviewResult {
  const { considerDays, revokeDays, signedOn } = NY_SEVERANCE;
  const reviewEnds = addDays(received, considerDays);
  const signedTooSoon = !!signed && signed.getTime() < received.getTime();
  const validSigned = signedTooSoon ? null : signed;
  const signedEarly = !!validSigned && validSigned.getTime() < reviewEnds.getTime();
  const beforeLaw = received.getTime() < isoToDate(signedOn)!.getTime();
  const receivedText = `Agreement received: ${formatLongDate(received)}`;

  const base = {
    category: "severance",
    dueDate: null,
    // The start date may change, so these are never shown as settled.
    basis: "estimated",
    source: NY_SEVERANCE_SOURCE,
    appliesIf: NY_SEVERANCE_APPLIES_IF,
    daysLeft: null,
    urgency: "undated",
  } as const;

  const review = redate(
    {
      ...base,
      id: "severance-review-period",
      title: "Your minimum time to consider the severance agreement ends",
      ruleLabel: `New York's ${considerDays}-day consideration period`,
      howCalculated:
        `New York's No Severance Ultimatums Act gives workers of any age at least ${considerDays} calendar days to consider a severance agreement that asks them to give up claims. ` +
        `The law doesn't say which day the count starts. We counted ${considerDays} days from the day you received the agreement.`,
      whatToDo: "Use the time to read the agreement and get advice if you want it. You can sign sooner, as long as it's your own choice and you weren't pressured.",
      confirm: "Find the actual deadline in your agreement; it may give you more time than the legal minimum.",
      inputsUsed: [receivedText],
    },
    reviewEnds,
    today,
  );

  const revoke = redate(
    {
      ...base,
      id: "severance-revocation",
      title: validSigned ? "Last day to revoke your signature" : `${revokeDays}-day window to change your mind after signing`,
      basis: validSigned ? "estimated" : "undated",
      ruleLabel: `New York's ${revokeDays}-day revocation period`,
      howCalculated:
        `New York's law lets you revoke a severance agreement within ${revokeDays} calendar days of signing it, and the agreement can't take effect until that period ends.` +
        (validSigned ? ` We counted ${revokeDays} days from the day you signed (${formatLongDate(validSigned)}).` : ""),
      whatToDo: `If you sign and then reconsider, revoke in writing within ${revokeDays} days, following the instructions in the agreement.`,
      confirm: "Your agreement should describe how to revoke and who to send it to.",
      inputsUsed: validSigned ? [`Signed: ${formatLongDate(validSigned)}`] : undefined,
    },
    validSigned ? addDays(validSigned, revokeDays) : null,
    today,
  );

  return {
    applies: true,
    rule: "new-york",
    notice: beforeLaw ? `${NY_SEVERANCE_BEFORE_SIGNING} ${NY_SEVERANCE_STATUS}` : NY_SEVERANCE_STATUS,
    items: sortItems([review, revoke]),
    checklist: null,
    reviewEnds: review.dueDate,
    revokeBy: revoke.dueDate,
    signedEarly,
    errors: signedTooSoon ? [SIGNED_BEFORE_RECEIPT] : [],
  };
}
