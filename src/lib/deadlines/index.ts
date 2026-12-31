/**
 * Deadline engine: turns what we know about a layoff into dated, sourced deadlines.
 *
 * Deterministic on purpose: no AI is involved, so the same answers always produce the
 * same dates, and every date says how it was worked out and where the rule comes from.
 * The product presents these as general information to confirm against the user's own
 * documents, never as legal advice. It runs entirely in the browser, so the free plan
 * never sends dates to a server.
 */

import { addDays, calendarDate, daysBetween, earlier, formatLongDate, parseDate, toISODate } from "./dates";
import { dataVerifiedDates } from "@/lib/rules";
import { computeFinalPay, finalPayCopy } from "@/lib/rules/finalPay";
import { usd } from "@/lib/rules/format";
import { loanOffsetDeadline } from "@/lib/rules/loanOffset";
import { analyzeGrants, isoTaxDate, type OptionGrant } from "@/lib/rules/options";
import { oldestDate, type Tier } from "@/lib/rules/provenance";

export type DeadlineCategory =
  | "severance" | "health" | "income" | "pay" | "retirement" | "equity" | "immigration" | "benefits" | "logistics";

/**
 * How a date was obtained:
 * - "document": stated in the user's documents or answers.
 * - "calculated": a fixed legal rule applied to a date the user gave us.
 * - "estimated": a rule or typical practice applied to an assumed date; confirm it.
 * - "undated": something to do relative to an event we can't date (e.g. "after you sign").
 */
export type DateBasis = "document" | "calculated" | "estimated" | "undated";

export type Urgency = "overdue" | "urgent" | "soon" | "later" | "undated";

export type DeadlineSource = {
  label: string;
  url: string;
  /** The statute, regulation or agency document the rule comes from. */
  citation?: string;
  /** "primary": statute, regulation or agency page. "secondary": a vendor or law-firm summary. */
  tier: Tier;
  /** ISO date we last checked the source. */
  verifiedOn: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  /** Whose summary a secondary source is. */
  vendor?: string | null;
};

export type DeadlineChecklist = { intro: string; items: string[]; outro: string };

export type DeadlineItem = {
  /** Stable rule id; reminders and the brief key on it. */
  id: string;
  category: DeadlineCategory;
  title: string;
  /** ISO date (YYYY-MM-DD), or null when undated. */
  dueDate: string | null;
  basis: DateBasis;
  /** The rule in a few words, for "Estimated, based on {rule} ({citation})". */
  ruleLabel?: string;
  /** Plain-language explanation of how the date was worked out. */
  howCalculated: string;
  whatToDo: string;
  /** What the user should check in their own paperwork. */
  confirm: string;
  /** Set when the item only applies in some situations we couldn't confirm. */
  appliesIf?: string;
  /** Shown prominently when the rule itself is changing or disputed. */
  notice?: string;
  /** The inputs the date was computed from, shown with the date. */
  inputsUsed?: string[];
  /** A "what your packet should contain" list (OWBPA group layoffs). */
  checklist?: DeadlineChecklist;
  /** Extra official links, e.g. where to file a wage claim. */
  links?: { label: string; url: string }[];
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
  /** Health FSA coverage end and the plan's run-out period, if the user knows them. */
  fsaCoverageEnd?: string | null;
  fsaRunOutDays?: number | null;
  equityType?: string | null;
  exerciseDeadline?: string | null;
  /** Option grants entered on the option card. */
  optionGrants?: OptionGrant[] | null;
  visaType?: string | null;
  onWorkVisa?: boolean | null;
  /** Authorized-stay end from the I-94 or petition, if the user entered it. */
  authorizedStayEnd?: string | null;
  returnEquipmentDeadline?: string | null;
  /** Two-letter code of the state where the work was performed. */
  workState?: string | null;
  /** Final-pay inputs: next regular payday, end of the pay period, written demand date. */
  nextPayday?: string | null;
  payPeriodEnd?: string | null;
  wageDemandDate?: string | null;
  /** Laid off or fired, for the states where final pay depends on it. */
  separationReason?: "layoff" | "discharge" | null;
  /** 401(k)/403(b) loan. */
  has401kLoan?: boolean | null;
  loanBalance?: number | null;
  loanOffsetDate?: string | null;
  loanOffsetReason?: "separation" | "other" | null;
  loanCurePeriodDays?: number | null;
  loanCashReceivedDate?: string | null;
  /** Spouse's employer health plan. */
  spouseHasPlan?: "yes" | "no" | "unsure" | null;
  losingMedicaidChip?: boolean | null;
};

/** Set once an employment lawyer signs off. No surface may claim a review its scope doesn't name. */
export type LegalReview = {
  reviewer: string;
  licensedIn: string[];
  /** ISO date of the review. */
  date: string;
  /** The surfaces reviewed, e.g. ["deadlines", "plan", "brief"]. */
  scope: string[];
};

export const LEGAL_REVIEW: LegalReview | null = null;

export function legalReviewCovers(surface: string): boolean {
  return LEGAL_REVIEW !== null && LEGAL_REVIEW.scope.includes(surface);
}

/**
 * DHS proposed on Sep 11, 2026 to eliminate the 60-day grace period (comments closed
 * Nov 10, 2026). Not final as of SOURCES.visaGrace.verifiedOn. Revisit when a final rule is
 * published: if adopted, set the visa source's effectiveFrom/effectiveTo by hand.
 */
export const VISA_GRACE_NOTICE =
  "The Department of Homeland Security proposed in September 2026 to end this grace period. It isn't final, but rules and enforcement can change quickly, so talk to an immigration attorney before relying on this date.";

export const SOURCES = {
  owbpa: {
    label: "29 U.S.C. § 626 (Older Workers Benefit Protection Act), Legal Information Institute",
    url: "https://www.law.cornell.edu/uscode/text/29/626",
    citation: "29 U.S.C. § 626(f); 29 C.F.R. § 1625.22",
    tier: "primary",
    verifiedOn: "2026-11-27",
  },
  cobra: {
    label: "U.S. Department of Labor: An employee's guide to COBRA",
    url: "https://www.dol.gov/agencies/ebsa/laws-and-regulations/laws/cobra",
    citation: "29 U.S.C. § 1165(a)(1) (election); § 1162(3) (first payment)",
    tier: "primary",
    verifiedOn: "2026-11-27",
  },
  marketplace: {
    label: "HealthCare.gov: Special Enrollment Period after losing coverage",
    url: "https://www.healthcare.gov/coverage-outside-open-enrollment/special-enrollment-period/",
    citation: "45 C.F.R. § 155.420(c)(2), (d)(1)",
    tier: "primary",
    verifiedOn: "2026-11-27",
  },
  spousePlan: {
    label: "U.S. Department of Labor: HIPAA special enrollment",
    url: "https://webapps.dol.gov/elaws/ebsa/health/employer/1C17.asp",
    citation: "29 U.S.C. § 1181(f)",
    tier: "primary",
    verifiedOn: "2026-11-27",
  },
  unemployment: {
    label: "Unemployment.gov (U.S. Department of Labor): find your state's unemployment office",
    url: "https://www.unemployment.gov",
    citation: "State unemployment insurance law, which varies by state",
    tier: "primary",
    verifiedOn: "2026-11-28",
  },
  loanOffset: {
    label: "IRS: Plan loan offsets",
    url: "https://www.irs.gov/retirement-plans/plan-loan-offsets",
    citation: "26 U.S.C. § 402(c)(3)(C)",
    tier: "primary",
    verifiedOn: "2026-11-28",
  },
  iso: {
    label: "IRS Topic 427: Stock options",
    url: "https://www.irs.gov/taxtopics/tc427",
    citation: "26 U.S.C. § 422(a)(2)",
    tier: "primary",
    verifiedOn: "2026-11-27",
  },
  visaGrace: {
    label: "8 C.F.R. § 214.1 (nonimmigrant status), Legal Information Institute",
    url: "https://www.law.cornell.edu/cfr/text/8/214.1",
    citation: "8 C.F.R. § 214.1(l)(2)",
    tier: "primary",
    verifiedOn: "2026-12-26",
  },
  fsa: {
    label: "IRS Publication 969: Flexible spending arrangements",
    url: "https://www.irs.gov/publications/p969",
    citation: "Your plan document; IRS Publication 969",
    tier: "primary",
    verifiedOn: "2026-11-27",
  },
  agreement: {
    label: "Your separation documents",
    url: "",
    tier: "primary",
    verifiedOn: "2026-11-27",
  },
} satisfies Record<string, DeadlineSource>;

/**
 * When these rules were last checked against their sources: the oldest verifiedOn across
 * the rules above and the data tables in src/data/rules. Not a legal review: see LEGAL_REVIEW.
 */
export const RULES_LAST_CHECKED: string =
  oldestDate([
    ...Object.values(SOURCES as Record<string, DeadlineSource>).filter((s) => s.url).map((s) => s.verifiedOn),
    ...dataVerifiedDates(),
  ]) ?? "2026-11-27";

/** Approved copy (report edge 3). Shown for workers 40+ in a group layoff. */
export const OWBPA_CHECKLIST: DeadlineChecklist = {
  intro:
    "Because you're 40 or older and this appears to be a group layoff, federal law (29 U.S.C. 626(f)(1)(H); 29 CFR 1625.22(f)) says your packet should include, in writing, at the start of your 45 days:",
  items: [
    "who was covered (the \"decisional unit,\" for example your department or facility);",
    "the selection or eligibility factors;",
    "the program's time limits;",
    "the job titles and individual ages of the people selected;",
    "the ages of people in the same unit who were not selected.",
  ],
  outro: "Check whether yours is there. If it's missing or unclear, you can ask HR for it. An employment lawyer can tell you what it means for your agreement.",
};

/** Approved copy (report edge 2). */
export const SPOUSE_PLAN_COPY =
  "If you lose job-based coverage, your spouse's employer plan generally must let you request enrollment for at least 30 days after your coverage ends (60 days if you lose Medicaid or CHIP). Some plans allow more time; ask that plan for its deadline. Coverage generally starts the first day of the month after the plan receives your request. If you choose COBRA instead, you generally get another 30-day window once your COBRA coverage runs out. (U.S. Department of Labor.)";

/** Approved copy (report edge 13). */
export const ISO_RULE_COPY =
  "Under federal tax law (26 U.S.C. §422(a)(2)), incentive stock options (ISOs) generally keep their special tax treatment only if exercised within 3 months after employment ends (1 year in some disability cases). ISOs exercised later are generally taxed like nonqualified stock options (NSOs). We show the earlier of \"3 months\" and \"90 days\" because they can differ by a day or two.";

export const OPTION_PLAN_COPY =
  "After this date, unexercised options typically expire. Confirm the exact date and time with your stock plan administrator. If the date falls on a weekend or holiday, don't assume you get extra time.";

/** Visas covered by the 60-day grace period in 8 CFR 214.1(l)(2). */
const GRACE_PERIOD_VISA = /\b(h-?1b1?|l-?1[ab]?|o-?1[ab]?|e-?[123]|tn)\b/i;

function urgencyFor(daysLeft: number | null): Urgency {
  if (daysLeft === null) return "undated";
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= 3) return "urgent";
  if (daysLeft <= 14) return "soon";
  return "later";
}

const formatDate = formatLongDate;

type Draft = Omit<DeadlineItem, "dueDate" | "daysLeft" | "urgency"> & { due: Date | null };

/**
 * Computes the user's deadlines, soonest first (overdue items first, undated last).
 * `today` is injectable for tests.
 */
export function computeDeadlines(input: DeadlineInput, today: Date = new Date()): DeadlineItem[] {
  const now = calendarDate(today);
  const separation = parseDate(input.terminationDate) ?? parseDate(input.lastWorkingDay);
  const separationText = separation ? formatDate(separation) : null;
  const lastDayInput = separationText ? `Last day of employment: ${separationText}` : null;
  const drafts: Draft[] = [];

  // ── Severance agreement ──────────────────────────────────────────────
  const signBy = parseDate(input.severanceSignDeadline);
  const releaseMayApply = input.releaseRequired !== false;
  const ageMayApply = input.age40Plus !== false;
  const owbpaChecklist = input.age40Plus === true && input.groupLayoff === true && releaseMayApply ? OWBPA_CHECKLIST : undefined;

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
      checklist: owbpaChecklist,
      inputsUsed: [`Signing deadline you entered: ${formatDate(signBy)}`],
      source: SOURCES.agreement,
    });
  } else if (releaseMayApply && ageMayApply && separation) {
    const receivedDate = parseDate(input.severanceReceivedDate);
    const received = receivedDate ?? separation;
    const days = input.groupLayoff ? 45 : 21;
    const basedOnGuess = !receivedDate || input.groupLayoff == null || input.age40Plus == null;
    drafts.push({
      id: "severance-review-period",
      category: "severance",
      title: "Your minimum review period for the severance agreement ends",
      due: addDays(received, days),
      basis: basedOnGuess ? "estimated" : "calculated",
      ruleLabel: `the OWBPA ${days}-day review period`,
      howCalculated:
        `Federal law (the Older Workers Benefit Protection Act) gives workers 40 and older at least 21 days to consider a release of age-discrimination claims, or 45 days when it's part of a group layoff. ` +
        `We counted ${days} days from ${receivedDate ? "the day you received the agreement" : `your last day (${separationText}), assuming that's when you received it`}. ` +
        "A material change to the offer restarts the period. You may sign earlier if you choose; the 7-day revocation period after signing can't be shortened.",
      whatToDo: "You don't have to sign before this period ends. Use the time to read the agreement and get advice if you want it.",
      confirm: "Find the actual deadline in your agreement; it may give you more time than the legal minimum.",
      appliesIf: input.age40Plus == null ? "You're 40 or older and the severance requires signing a release" : undefined,
      checklist: owbpaChecklist,
      inputsUsed: [receivedDate ? `Agreement received: ${formatDate(receivedDate)}` : lastDayInput!],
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
    const coverageInput = statedCoverageEnd
      ? `Coverage end date you entered: ${formatDate(statedCoverageEnd)}`
      : `Assumed coverage end: ${formatDate(coverageEnd)} (end of the month you left)`;

    drafts.push({
      id: "health-marketplace",
      category: "health",
      title: "Last day to enroll in a Marketplace (ACA) plan",
      due: addDays(coverageEnd, 60),
      basis: statedCoverageEnd ? "calculated" : "estimated",
      ruleLabel: "the 60-day Special Enrollment Period",
      howCalculated: `Losing job-based coverage opens a 60-day Special Enrollment Period. We counted 60 days from ${coverageText}.`,
      whatToDo: "Compare a Marketplace plan with COBRA before this date. With lower income after a layoff you may qualify for savings that make it much cheaper.",
      confirm: "Check your coverage end date with HR or your benefits portal.",
      inputsUsed: [coverageInput],
      source: SOURCES.marketplace,
    });

    drafts.push({
      id: "health-cobra-election",
      category: "health",
      title: "Earliest likely deadline to elect COBRA",
      due: addDays(coverageEnd, 60),
      basis: statedCoverageEnd ? "calculated" : "estimated",
      ruleLabel: "the 60-day COBRA election period",
      howCalculated:
        `You have at least 60 days to elect COBRA, counted from the later of losing coverage or receiving your COBRA election notice. ` +
        `We counted from ${coverageText}; if your notice arrives later, your deadline is later.`,
      whatToDo: "Coverage elected within the window is retroactive, so you can wait to decide, but don't miss the date on your election notice.",
      confirm: "Use the exact deadline printed on your COBRA election notice.",
      appliesIf: "Your employer had 20 or more employees (smaller employers may be covered by a state \"mini-COBRA\" law)",
      inputsUsed: [coverageInput],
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

    if (input.spouseHasPlan === "yes" || input.spouseHasPlan === "unsure") {
      const windowDays = input.losingMedicaidChip ? 60 : 30;
      drafts.push({
        id: "health.spouse-plan-special-enrollment",
        category: "health",
        title: "Spouse's employer plan: estimated last day to request enrollment",
        due: addDays(coverageEnd, windowDays),
        basis: statedCoverageEnd ? "calculated" : "estimated",
        ruleLabel: `HIPAA special enrollment (at least ${windowDays} days after coverage ends)`,
        howCalculated: `${SPOUSE_PLAN_COPY} We counted ${windowDays} days from ${coverageText}.`,
        whatToDo: "Compare it with COBRA and the Marketplace before the earliest of these dates.",
        confirm: "Your spouse's plan administrator or HR can confirm the plan's deadline and how to request enrollment.",
        appliesIf: input.spouseHasPlan === "unsure" ? "Your spouse has health coverage through their employer" : undefined,
        inputsUsed: [coverageInput, ...(input.losingMedicaidChip ? ["Losing Medicaid or CHIP: yes"] : [])],
        source: SOURCES.spousePlan,
      });
    }
  }

  // ── Income ───────────────────────────────────────────────────────────
  if (separation) {
    drafts.push({
      id: "income-unemployment",
      category: "income",
      title: "File for unemployment benefits",
      due: addDays(separation, 7),
      basis: "estimated",
      ruleLabel: "a suggested one-week filing target",
      howCalculated: `There's no single legal deadline, but most states pay from the week you file, not your last day, so we suggest filing within a week of ${separationText}.`,
      whatToDo: "File with your state's unemployment office. Report any severance honestly: in some states it delays benefits, in others it doesn't. The state decides eligibility, so file even if you received severance.",
      confirm: "Check your state's rules on severance, PTO payout and the waiting week.",
      inputsUsed: [lastDayInput!],
      source: SOURCES.unemployment,
    });
  }

  // ── Final pay ────────────────────────────────────────────────────────
  if (separation && input.workState) {
    const fp = computeFinalPay(input.workState, {
      lastDay: separation,
      nextPayday: parseDate(input.nextPayday),
      payPeriodEnd: parseDate(input.payPeriodEnd),
      demandDate: parseDate(input.wageDemandDate),
      reason: input.separationReason ?? null,
    });
    if (fp) {
      const copy = finalPayCopy(fp);
      const used = [lastDayInput!, `State where you worked: ${fp.stateName}`];
      if (parseDate(input.nextPayday)) used.push(`Next regular payday: ${formatDate(parseDate(input.nextPayday)!)}`);
      if (parseDate(input.payPeriodEnd)) used.push(`End of your last pay period: ${formatDate(parseDate(input.payPeriodEnd)!)}`);
      if (input.separationReason) used.push(`How your job ended: ${input.separationReason === "layoff" ? "laid off" : "fired"}`);
      if (parseDate(input.wageDemandDate)) used.push(`Written request for final pay: ${formatDate(parseDate(input.wageDemandDate)!)}`);
      drafts.push({
        id: "pay.final-paycheck",
        category: "pay",
        title: "Final paycheck due",
        due: fp.date,
        basis: fp.date ? "calculated" : "undated",
        ruleLabel: `${fp.stateName}'s final-pay rule`,
        howCalculated: [copy.lead, copy.vacation, copy.penalty, fp.note].filter(Boolean).join(" "),
        whatToDo: `${copy.contactPrefix} ${fp.wageClaim.label}.`,
        confirm: "Check the date and amount on your final pay stub, including any accrued vacation your state or policy covers.",
        appliesIf: "Your job ended involuntarily (a layoff or discharge); different rules can apply if you resigned",
        inputsUsed: used,
        links: [{ label: `Contact ${fp.wageClaim.label}`, url: fp.wageClaim.url }],
        source: {
          label: fp.provenance.label,
          url: fp.provenance.url,
          citation: fp.provenance.citation,
          tier: fp.provenance.tier,
          verifiedOn: fp.provenance.verifiedOn,
          vendor: fp.provenance.vendor ?? null,
        },
      });
    }
  }

  // ── Retirement: 401(k)/403(b) loan offset ─────────────────────────────
  if (input.has401kLoan) {
    const offset = loanOffsetDeadline({
      separation,
      offsetDate: parseDate(input.loanOffsetDate),
      offsetReason: input.loanOffsetReason ?? null,
      curePeriodDays: input.loanCurePeriodDays ?? null,
      cashReceivedDate: parseDate(input.loanCashReceivedDate),
    });
    if (offset) {
      const balance = input.loanBalance && input.loanBalance > 0 ? usd(input.loanBalance) : null;
      const offsetText = offset.offsetEstimated
        ? `We estimated the offset date as ${formatDate(offset.offsetDate)}${input.loanCurePeriodDays ? " (your last day plus the plan's cure period)" : " (your last day, the earliest it can happen)"}; your plan's notice gives the actual date.`
        : `Your plan offset the loan on ${formatDate(offset.offsetDate)}.`;
      const used = [
        ...(lastDayInput ? [lastDayInput] : []),
        offset.offsetEstimated ? `Offset date (estimated): ${formatDate(offset.offsetDate)}` : `Offset date you entered: ${formatDate(offset.offsetDate)}`,
        ...(balance ? [`Loan balance you entered: ${balance}`] : []),
      ];
      if (offset.kind === "qplo") {
        drafts.push({
          id: "retirement.loan-offset-rollover",
          category: "retirement",
          title: "401(k) loan offset: estimated rollover deadline",
          due: offset.dueDate,
          basis: offset.offsetEstimated ? "estimated" : "calculated",
          ruleLabel: "IRS: qualified plan loan offset",
          howCalculated:
            `Tax-return due date for the year of the offset, including extensions. If your plan reduces ("offsets") your account by your ${balance ?? "unpaid"} loan because your job ended, the IRS treats that as a distribution, and you can generally roll the same amount, from other money, into an IRA or eligible plan by your federal tax-return due date for ${offset.offsetYear}: ${formatDate(offset.dueDate)}, or ${formatDate(offset.extendedDueDate!)} if you get an extension. ${offsetText}` +
            (offset.duePublished ? "" : " These dates are calendar-computed; the IRS confirms them each January."),
          whatToDo: "If you don't roll it over, it's generally taxable income and may carry a 10% additional tax if you're under 59½. Your plan's rules control; a tax professional can confirm how this applies to you.",
          confirm: "Your plan's offset notice or Form 1099-R (code M)",
          appliesIf: offset.offsetEstimated ? "Your plan offsets the loan because your job ended" : undefined,
          inputsUsed: used,
          source: SOURCES.loanOffset,
        });
      } else {
        drafts.push({
          id: "retirement.loan-offset-rollover",
          category: "retirement",
          title: "401(k) loan offset: 60-day rollover deadline",
          due: offset.dueDate,
          basis: offset.offsetEstimated ? "estimated" : "calculated",
          ruleLabel: "the 60-day rollover rule",
          howCalculated: `Because this offset isn't tied to your job ending, or came more than 12 months after it, the usual 60-day rollover window applies: by ${formatDate(offset.dueDate)}. ${offsetText}`,
          whatToDo: "Your plan's rules control; a tax professional can confirm how this applies to you.",
          confirm: "Your plan's offset notice or Form 1099-R",
          inputsUsed: used,
          source: SOURCES.loanOffset,
        });
      }
      if (offset.cashDue) {
        drafts.push({
          id: "retirement.loan-cash-rollover",
          category: "retirement",
          title: "Cash from your plan: 60-day rollover deadline",
          due: offset.cashDue,
          basis: "calculated",
          ruleLabel: "the 60-day rollover rule",
          howCalculated: `Any cash you received from the plan has its own 60-day rollover window: by ${formatDate(offset.cashDue)}.`,
          whatToDo: "20% withholding generally applies to cash paid to you; a tax professional can confirm how this applies to you.",
          confirm: "Your plan's distribution statement or Form 1099-R",
          inputsUsed: [`Cash received on: ${formatDate(parseDate(input.loanCashReceivedDate)!)}`],
          source: SOURCES.loanOffset,
        });
      }
    }
  }

  // ── Equity: plan deadline and ISO tax date, kept apart ───────────────
  const exerciseBy = parseDate(input.exerciseDeadline);
  const grants = (input.optionGrants ?? []).filter((g) => (g.vestedShares ?? 0) > 0 || g.period);
  const typeText = input.equityType ?? "";
  const hasOptions = grants.length > 0 || /option|iso|nso|nqso/i.test(typeText);
  const nsoOnly = grants.length > 0
    ? grants.every((g) => g.kind === "nso")
    : /\b(nso|nqso)s?\b/i.test(typeText) && !/\bisos?\b/i.test(typeText);

  if (hasOptions && (exerciseBy || separation)) {
    let planDue: Date;
    let planBasis: DateBasis;
    let planHow: string;
    if (exerciseBy) {
      planDue = exerciseBy;
      planBasis = "document";
      planHow = "This is the exercise deadline from your documents or answers.";
    } else {
      const analysis = grants.length ? analyzeGrants(grants, separation!) : null;
      const earliest = analysis?.grants.reduce((a, b) => (a.planDate.getTime() <= b.planDate.getTime() ? a : b));
      planDue = earliest ? earliest.planDate : addDays(separation!, 90);
      const estimated = earliest ? earliest.planEstimated : true;
      planBasis = estimated ? "estimated" : "calculated";
      planHow = estimated
        ? `A 90-day estimate from ${separationText}. Your plan may differ; check your grant documents.`
        : `Your plan's post-termination exercise period${earliest!.grant.periodSource ? ` (${earliest!.grant.periodSource})` : ""}, counted from ${separationText} in the document's own unit.`;
    }
    drafts.push({
      id: "equity.option-plan-deadline",
      category: "equity",
      title: "Stock options: plan exercise deadline",
      due: planDue,
      basis: planBasis,
      ruleLabel: planBasis === "document" ? undefined : "your plan's exercise period",
      howCalculated: planHow,
      whatToDo: OPTION_PLAN_COPY,
      confirm: "Check your option grant agreement or your equity platform (e.g. Carta, E*TRADE) for the exact date and time zone.",
      inputsUsed: exerciseBy ? [`Exercise deadline you entered: ${formatDate(exerciseBy)}`] : [lastDayInput!],
      source: SOURCES.agreement,
    });

    if (separation && !nsoOnly) {
      const isoDate = isoTaxDate(separation);
      const mixed = grants.length > 0 && grants.some((g) => g.kind !== "iso");
      drafts.push({
        id: "equity.iso-tax-date",
        category: "equity",
        title: "ISO tax-treatment date",
        due: isoDate,
        basis: "calculated",
        ruleLabel: "the ISO 3-month rule",
        howCalculated: `${ISO_RULE_COPY} For you: on or before ${formatDate(isoDate)}.` +
          (planDue.getTime() > isoDate.getTime()
            ? ` Your plan deadline (${formatDate(planDue)}) is later, so ISOs exercised after ${formatDate(isoDate)} are generally taxed like NSOs.`
            : " Your plan deadline is on or before this date, so the plan date controls."),
        whatToDo: "NovaPivots shows dates and general rules, not whether or when to exercise. A CPA, enrolled agent or tax attorney can tell you how this applies to you.",
        confirm: "Whether your options are ISOs or NSOs: your grant documents or equity portal.",
        appliesIf: mixed || grants.length === 0 ? "Some or all of your options are incentive stock options (ISOs)" : undefined,
        inputsUsed: [lastDayInput!],
        source: SOURCES.iso,
      });
    }
  }

  // ── Immigration ──────────────────────────────────────────────────────
  const visa = input.visaType ?? "";
  if (separation && GRACE_PERIOD_VISA.test(visa)) {
    const stayEnd = parseDate(input.authorizedStayEnd);
    const sixtyDays = addDays(separation, 60);
    const due = earlier(sixtyDays, stayEnd)!;
    drafts.push({
      id: "immigration-grace-period",
      category: "immigration",
      title: "Grace period: estimated end under the current rule",
      due,
      basis: "calculated",
      ruleLabel: "the 60-day grace period",
      howCalculated:
        `Estimated end date: ${formatDate(due)}, the earlier of 60 days after your last day of employment (${separationText}) or the end of your authorized stay (${stayEnd ? `${formatDate(stayEnd)}, which you entered` : "add it from your I-94 to check"}). ` +
        "Under the current rule (8 CFR 214.1(l)(2)), DHS may allow up to 60 consecutive days, once per authorization period. It does not allow you to work, and DHS may shorten or deny it. Some attorneys have reported enforcement notices issued during this period.",
      whatToDo: "Which options, if any, fit your situation is a legal question. An immigration attorney or a DOJ-accredited representative can advise you.",
      confirm: "Check your I-94 expiration date: if it's earlier, it's your real deadline.",
      notice: VISA_GRACE_NOTICE,
      inputsUsed: [lastDayInput!, ...(stayEnd ? [`Authorized stay ends: ${formatDate(stayEnd)}`] : [])],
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
      whatToDo: "Add your visa type. An immigration attorney or a DOJ-accredited representative can advise you on your options.",
      confirm: "Check your I-94 and any documents from your employer's immigration counsel.",
      source: SOURCES.visaGrace,
    });
  }

  // ── Benefits ─────────────────────────────────────────────────────────
  if (input.hasFsa && separation) {
    const fsaEnd = parseDate(input.fsaCoverageEnd) ?? separation;
    const runOut = input.fsaRunOutDays && input.fsaRunOutDays > 0 ? Math.round(input.fsaRunOutDays) : null;
    drafts.push({
      id: "benefits-fsa-claims",
      category: "benefits",
      title: "Submit health FSA claims",
      due: addDays(fsaEnd, runOut ?? 90),
      basis: runOut ? "calculated" : "estimated",
      ruleLabel: runOut ? "your plan's run-out period" : "a typical 90-day run-out period",
      howCalculated: runOut
        ? `FSA claim deadline = coverage end (${formatDate(fsaEnd)}) + your plan's ${runOut}-day run-out period.`
        : `FSA coverage usually ends on your last day, and plans allow a run-out period to submit claims, often 90 days. We counted 90 days from ${formatDate(fsaEnd)}.`,
      whatToDo: "Submit receipts for eligible expenses from before coverage ended. Unclaimed money is usually lost.",
      confirm: "Your FSA administrator's site shows the real run-out deadline.",
      inputsUsed: [
        parseDate(input.fsaCoverageEnd) ? `FSA coverage end you entered: ${formatDate(fsaEnd)}` : lastDayInput!,
        ...(runOut ? [`Run-out period you entered: ${runOut} days`] : []),
      ],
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
