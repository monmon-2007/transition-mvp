/**
 * Deadline engine: turns what we know about a layoff into dated, sourced deadlines.
 *
 * Deterministic on purpose: no AI is involved, so the same answers always produce the
 * same dates, and every date says how it was worked out and where the rule comes from.
 * The product presents these as general information to confirm against the user's own
 * documents, never as legal advice.
 */

import { addDays, calendarDate, daysBetween, parseDate, toISODate } from "./dates";

export type DeadlineCategory =
  | "severance" | "health" | "income" | "equity" | "immigration" | "benefits" | "logistics";

/**
 * How a date was obtained:
 * - "document": stated in the user's documents or answers.
 * - "calculated": a fixed legal rule applied to a date the user gave us.
 * - "estimated": a rule or typical practice applied to an assumed date; confirm it.
 * - "undated": something to do relative to an event we can't date (e.g. "after you sign").
 */
export type DateBasis = "document" | "calculated" | "estimated" | "undated";

export type Urgency = "overdue" | "urgent" | "soon" | "later" | "undated";

export type DeadlineItem = {
  id: string;
  category: DeadlineCategory;
  title: string;
  /** ISO date (YYYY-MM-DD), or null when undated. */
  dueDate: string | null;
  basis: DateBasis;
  /** Plain-language explanation of how the date was worked out. */
  howCalculated: string;
  whatToDo: string;
  /** What the user should check in their own paperwork. */
  confirm: string;
  /** Set when the item only applies in some situations we couldn't confirm. */
  appliesIf?: string;
  /** Shown prominently when the rule itself is changing or disputed. */
  notice?: string;
  source: DeadlineSource;
  daysLeft: number | null;
  urgency: Urgency;
};

export type DeadlineInput = {
  /** Last day of employment / termination date (either; termination wins). */
  terminationDate?: string | null;
  lastWorkingDay?: string | null;
  /** Signing deadline stated in the severance agreement. */
  severanceSignDeadline?: string | null;
  /** When the user received the severance agreement, if known. */
  severanceReceivedDate?: string | null;
  /** Whether the severance requires signing a release of claims. null = unknown. */
  releaseRequired?: boolean | null;
  /** Age 40 or older (OWBPA timelines apply). null = unknown. */
  age40Plus?: boolean | null;
  /** Part of a group layoff / exit program (45 days instead of 21). null = unknown. */
  groupLayoff?: boolean | null;
  healthCoverageEnds?: string | null;
  hasFsa?: boolean | null;
  equityType?: string | null;
  exerciseDeadline?: string | null;
  visaType?: string | null;
  onWorkVisa?: boolean | null;
  returnEquipmentDeadline?: string | null;
};

export type DeadlineSource = {
  label: string;
  url: string;
  /** The statute or regulation the rule comes from. */
  citation?: string;
};

/**
 * When these rules were last checked against their sources. Update it, and the rule
 * tests, whenever a rule is re-verified. Not a legal review: see LEGAL_REVIEW.
 */
export const RULES_LAST_CHECKED = "2026-11-27";
/** Set to the date of an employment lawyer's sign-off once it happens. */
export const LEGAL_REVIEW: string | null = null;

/**
 * DHS proposed on Sep 11, 2026 to eliminate the 60-day grace period (comments closed
 * Nov 10, 2026). Not final as of RULES_LAST_CHECKED. Revisit when a final rule is
 * published: if adopted, change the visa rule and its effective date.
 */
export const VISA_GRACE_NOTICE =
  "The Department of Homeland Security proposed in September 2026 to end this grace period. It isn't final, but rules and enforcement can change quickly, so talk to an immigration attorney before relying on this date.";

export const SOURCES: Record<string, DeadlineSource> = {
  owbpa: {
    label: "EEOC: Understanding waivers in severance agreements",
    url: "https://www.eeoc.gov/laws/guidance/understanding-waivers-discrimination-claims-employee-severance-agreements",
    citation: "29 U.S.C. § 626(f); 29 C.F.R. § 1625.22",
  },
  cobra: {
    label: "U.S. Department of Labor: An employee's guide to COBRA",
    url: "https://www.dol.gov/agencies/ebsa/laws-and-regulations/laws/cobra",
    citation: "29 U.S.C. § 1165(a)(1) (election); § 1162(3) (first payment)",
  },
  marketplace: {
    label: "HealthCare.gov: Special Enrollment Period after losing coverage",
    url: "https://www.healthcare.gov/coverage-outside-open-enrollment/special-enrollment-period/",
    citation: "45 C.F.R. § 155.420(c)(2), (d)(1)",
  },
  unemployment: {
    label: "CareerOneStop (U.S. DOL): Find your state's unemployment office",
    url: "https://www.careeronestop.org/LocalHelp/UnemploymentBenefits/find-unemployment-benefits.aspx",
    citation: "State unemployment insurance law (varies by state)",
  },
  iso: {
    label: "IRS Topic 427: Stock options",
    url: "https://www.irs.gov/taxtopics/tc427",
    citation: "26 U.S.C. § 422(a)(2)",
  },
  visaGrace: {
    label: "USCIS: Options for nonimmigrant workers following termination",
    url: "https://www.uscis.gov/working-in-the-united-states/options-for-nonimmigrant-workers-following-termination-of-employment",
    citation: "8 C.F.R. § 214.1(l)(2)",
  },
  fsa: {
    label: "IRS Publication 969: Flexible spending arrangements",
    url: "https://www.irs.gov/publications/p969",
    citation: "Your plan document; IRS Publication 969",
  },
  agreement: {
    label: "Your separation documents",
    url: "",
  },
};

/** Visas covered by the 60-day grace period in 8 CFR 214.1(l)(2). */
const GRACE_PERIOD_VISA = /\b(h-?1b1?|l-?1[ab]?|o-?1[ab]?|e-?[123]|tn)\b/i;

function urgencyFor(daysLeft: number | null): Urgency {
  if (daysLeft === null) return "undated";
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= 3) return "urgent";
  if (daysLeft <= 14) return "soon";
  return "later";
}

function formatDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

type Draft = Omit<DeadlineItem, "dueDate" | "daysLeft" | "urgency"> & { due: Date | null };

/**
 * Computes the user's deadlines, soonest first (overdue items first, undated last).
 * `today` is injectable for tests.
 */
export function computeDeadlines(input: DeadlineInput, today: Date = new Date()): DeadlineItem[] {
  const now = calendarDate(today);
  const separation = parseDate(input.terminationDate) ?? parseDate(input.lastWorkingDay);
  const separationText = separation ? formatDate(separation) : null;
  const drafts: Draft[] = [];

  // ── Severance agreement ──────────────────────────────────────────────
  const signBy = parseDate(input.severanceSignDeadline);
  const releaseMayApply = input.releaseRequired !== false;
  const ageMayApply = input.age40Plus !== false;

  if (signBy) {
    drafts.push({
      id: "severance-sign",
      category: "severance",
      title: "Decide whether to sign your severance agreement",
      due: signBy,
      basis: "document",
      howCalculated: "This is the signing deadline stated in your severance agreement.",
      whatToDo: "Read the agreement in full before signing. If anything is unclear, this is the time to ask questions or have an employment lawyer review it.",
      confirm: "Check the agreement's exact wording: some deadlines are a date, others are a number of days after you received it.",
      source: SOURCES.agreement,
    });
  } else if (releaseMayApply && ageMayApply && separation) {
    const received = parseDate(input.severanceReceivedDate) ?? separation;
    const days = input.groupLayoff ? 45 : 21;
    const basedOnGuess = !parseDate(input.severanceReceivedDate) || input.groupLayoff == null || input.age40Plus == null;
    drafts.push({
      id: "severance-review-period",
      category: "severance",
      title: "Your minimum review period for the severance agreement ends",
      due: addDays(received, days),
      basis: basedOnGuess ? "estimated" : "calculated",
      howCalculated:
        `Federal law (the Older Workers Benefit Protection Act) gives workers 40 and older at least 21 days to consider a release of age-discrimination claims, or 45 days when it's part of a group layoff. ` +
        `We counted ${days} days from ${parseDate(input.severanceReceivedDate) ? "the day you received the agreement" : `your last day (${separationText}), assuming that's when you received it`}.`,
      whatToDo: "You don't have to sign before this period ends. Use the time to read the agreement and get advice if you want it.",
      confirm: "Find the actual deadline in your agreement; it may give you more time than the legal minimum.",
      appliesIf: input.age40Plus == null ? "You're 40 or older and the severance requires signing a release" : undefined,
      source: SOURCES.owbpa,
    });
  } else if (releaseMayApply) {
    drafts.push({
      id: "severance-find-deadline",
      category: "severance",
      title: "Find the signing deadline in your severance agreement",
      due: null,
      basis: "undated",
      howCalculated: "We don't have a signing deadline yet. Add it, or upload your agreement, and it will appear here with a date.",
      whatToDo: "Look for a phrase like \"must be signed and returned by\" or \"within X days of receipt\".",
      confirm: "If the agreement doesn't state a deadline, ask HR in writing.",
      source: SOURCES.agreement,
    });
  }

  if (releaseMayApply && ageMayApply) {
    drafts.push({
      id: "severance-revocation",
      category: "severance",
      title: "7-day window to change your mind after signing",
      due: null,
      basis: "undated",
      howCalculated: "For workers 40 and older, federal law gives 7 days after signing a release of age claims to revoke it. This window can't be shortened.",
      whatToDo: "If you sign and then reconsider, revoke in writing within 7 days, following the instructions in the agreement.",
      confirm: "Your agreement should describe how to revoke and who to send it to.",
      appliesIf: input.age40Plus == null ? "You're 40 or older" : undefined,
      source: SOURCES.owbpa,
    });
  }

  // ── Health coverage ──────────────────────────────────────────────────
  const statedCoverageEnd = parseDate(input.healthCoverageEnds);
  // Many employer plans run to the end of the month you leave; use that if we have nothing better.
  const assumedCoverageEnd = separation
    ? new Date(Date.UTC(separation.getUTCFullYear(), separation.getUTCMonth() + 1, 0))
    : null;
  const coverageEnd = statedCoverageEnd ?? assumedCoverageEnd;

  if (coverageEnd) {
    const coverageText = statedCoverageEnd
      ? `your coverage end date (${formatDate(statedCoverageEnd)})`
      : `the end of the month you left (${formatDate(coverageEnd)}), when many employer plans end`;

    drafts.push({
      id: "health-marketplace",
      category: "health",
      title: "Last day to enroll in a Marketplace (ACA) plan",
      due: addDays(coverageEnd, 60),
      basis: statedCoverageEnd ? "calculated" : "estimated",
      howCalculated: `Losing job-based coverage opens a 60-day Special Enrollment Period. We counted 60 days from ${coverageText}.`,
      whatToDo: "Compare a Marketplace plan with COBRA before this date. With lower income after a layoff you may qualify for savings that make it much cheaper.",
      confirm: "Check your coverage end date with HR or your benefits portal.",
      source: SOURCES.marketplace,
    });

    drafts.push({
      id: "health-cobra-election",
      category: "health",
      title: "Earliest likely deadline to elect COBRA",
      due: addDays(coverageEnd, 60),
      basis: statedCoverageEnd ? "calculated" : "estimated",
      howCalculated:
        `You have at least 60 days to elect COBRA, counted from the later of losing coverage or receiving your COBRA election notice. ` +
        `We counted from ${coverageText}; if your notice arrives later, your deadline is later.`,
      whatToDo: "Coverage elected within the window is retroactive, so you can wait to decide, but don't miss the date on your election notice.",
      confirm: "Use the exact deadline printed on your COBRA election notice.",
      appliesIf: "Your employer had 20 or more employees (smaller employers may be covered by a state \"mini-COBRA\" law)",
      source: SOURCES.cobra,
    });

    drafts.push({
      id: "health-cobra-payment",
      category: "health",
      title: "First COBRA payment is due 45 days after you elect",
      due: null,
      basis: "undated",
      howCalculated: "After you elect COBRA, you have 45 days to pay the first premium, which covers the months back to when your coverage ended.",
      whatToDo: "Budget for the first payment, which can cover more than one month.",
      confirm: "Your plan's COBRA notice lists the amount and where to pay.",
      appliesIf: "You elect COBRA",
      source: SOURCES.cobra,
    });
  }

  // ── Income ───────────────────────────────────────────────────────────
  if (separation) {
    drafts.push({
      id: "income-unemployment",
      category: "income",
      title: "File for unemployment benefits",
      due: addDays(separation, 7),
      basis: "estimated",
      howCalculated: `There's no single legal deadline, but most states pay from the week you file, not your last day, so we suggest filing within a week of ${separationText}.`,
      whatToDo: "File with your state's unemployment office. Report any severance honestly: in some states it delays benefits, in others it doesn't.",
      confirm: "Check your state's rules on severance, PTO payout and the waiting week.",
      source: SOURCES.unemployment,
    });
  }

  // ── Equity ───────────────────────────────────────────────────────────
  const exerciseBy = parseDate(input.exerciseDeadline);
  const hasOptions = /option|iso|nso|nqso/i.test(input.equityType ?? "");
  if (exerciseBy) {
    drafts.push({
      id: "equity-exercise",
      category: "equity",
      title: "Last day to exercise vested stock options",
      due: exerciseBy,
      basis: "document",
      howCalculated: "This is the exercise deadline from your documents or answers.",
      whatToDo: "Decide whether to exercise vested options before they expire. Exercising can have tax consequences; consider talking to a tax professional.",
      confirm: "Check your option agreement and your equity platform (e.g. Carta, E*TRADE) for the exact date and time zone.",
      source: SOURCES.iso,
    });
  } else if (hasOptions && separation) {
    drafts.push({
      id: "equity-exercise",
      category: "equity",
      title: "Likely last day to exercise vested stock options",
      due: addDays(separation, 90),
      basis: "estimated",
      howCalculated:
        `Many option plans give 90 days after you leave to exercise vested options, so we counted 90 days from ${separationText}. ` +
        `Incentive stock options (ISOs) exercised more than 3 months after leaving are taxed as non-qualified options.`,
      whatToDo: "Find your real exercise window before deciding. Some companies allow longer, some less.",
      confirm: "Check your option grant agreement or your equity platform.",
      source: SOURCES.iso,
    });
  }

  // ── Immigration ──────────────────────────────────────────────────────
  const visa = input.visaType ?? "";
  if (separation && GRACE_PERIOD_VISA.test(visa)) {
    drafts.push({
      id: "immigration-grace-period",
      category: "immigration",
      title: "End of the 60-day grace period to keep your status",
      due: addDays(separation, 60),
      basis: "calculated",
      howCalculated:
        `Workers on ${visa.trim()} and similar visas get a grace period of up to 60 days after employment ends (or until the I-94 expires, if sooner) to find a new sponsor, change status, or leave. ` +
        `We counted 60 days from ${separationText}.`,
      whatToDo: "Talk to an immigration attorney early. A new employer's petition, a change of status, or departure must happen within this window.",
      confirm: "Check your I-94 expiration date: if it's earlier, it's your real deadline.",
      notice: VISA_GRACE_NOTICE,
      source: SOURCES.visaGrace,
    });
  } else if (input.onWorkVisa) {
    drafts.push({
      id: "immigration-check",
      category: "immigration",
      title: "Confirm your immigration deadlines",
      due: null,
      basis: "undated",
      howCalculated: "Your visa status may depend on your job, but we don't know which visa you hold, so we can't work out a date.",
      whatToDo: "Add your visa type, and talk to an immigration attorney as soon as you can.",
      confirm: "Check your I-94 and any documents from your employer's immigration counsel.",
      source: SOURCES.visaGrace,
    });
  }

  // ── Benefits ─────────────────────────────────────────────────────────
  if (input.hasFsa && separation) {
    drafts.push({
      id: "benefits-fsa-claims",
      category: "benefits",
      title: "Submit health FSA claims",
      due: addDays(separation, 90),
      basis: "estimated",
      howCalculated: `FSA coverage usually ends on your last day, and plans allow a run-out period to submit claims, often 90 days. We counted 90 days from ${separationText}.`,
      whatToDo: "Submit receipts for eligible expenses from before your last day. Unclaimed money is usually lost.",
      confirm: "Your FSA administrator's site shows the real run-out deadline.",
      source: SOURCES.fsa,
    });
  }

  // ── Logistics ────────────────────────────────────────────────────────
  const equipmentBy = parseDate(input.returnEquipmentDeadline);
  if (equipmentBy) {
    drafts.push({
      id: "logistics-equipment",
      category: "logistics",
      title: "Return company equipment",
      due: equipmentBy,
      basis: "document",
      howCalculated: "This is the return date from your documents or answers.",
      whatToDo: "Return the laptop and other equipment, and keep the shipping receipt. Some agreements make severance depend on it.",
      confirm: "Check whether your severance depends on returning equipment.",
      source: SOURCES.agreement,
    });
  }

  return drafts
    .map(({ due, ...rest }) => {
      const daysLeft = due ? daysBetween(now, due) : null;
      return { ...rest, dueDate: due ? toISODate(due) : null, daysLeft, urgency: urgencyFor(daysLeft) };
    })
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });
}
