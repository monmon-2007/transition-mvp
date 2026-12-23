/**
 * Severance clause explainer.
 *
 * Replaces the "severance fairness score". For each term found in the user's documents
 * it says, in plain language, what that kind of clause generally does and which
 * questions to put to HR or an employment lawyer. It never says whether the user should
 * sign, whether the offer is fair, or whether a clause is enforceable against them —
 * that is individualized legal advice, which this product does not give.
 */

import type { LayoffIntakeApiResponse } from "@/lib/api/layoffIntake";
import type { ExtractedLayoffData } from "@/lib/api/documentAnalysis";

export type ClauseExplanation = {
  id: string;
  title: string;
  /** What the user's documents or answers say, in their words. */
  found: string;
  /** What this kind of clause generally does. */
  meaning: string;
  /** Questions to ask HR or an employment lawyer. */
  questions: string[];
};

type Intake = Partial<LayoffIntakeApiResponse>;

const isYes = (v: string | null | undefined) => !!v && /^(y|yes|true)\b/i.test(v.trim());
const present = (v: string | null | undefined) => !!v && v.trim() !== "" && !/^(n|no|none|false|unknown|unsure)\b/i.test(v.trim());

/** Joins non-empty parts with " · ". */
const describe = (...parts: (string | null | undefined)[]) =>
  parts.filter((p) => p && p.trim()).join(" · ");

export function explainClauses(intake: Intake | null | undefined): ClauseExplanation[] {
  if (!intake) return [];
  const out: ClauseExplanation[] = [];

  if (present(intake.severanceAmount) || present(intake.severanceOffered)) {
    out.push({
      id: "payment",
      title: "Severance payment",
      found: describe(intake.severanceAmount ?? intake.severanceOffered, intake.severanceDuration, intake.severancePaymentType),
      meaning:
        "Severance is usually paid either as a lump sum or as salary continuation over a period of weeks. " +
        "It is generally taxed as ordinary wages. Many agreements make payment conditional on signing and not revoking the release.",
      questions: [
        "When exactly will the first payment arrive, and is it paid as a lump sum or over time?",
        "Is payment conditional on anything besides signing (returning equipment, a transition period)?",
        "Does the amount include accrued PTO, or is PTO paid separately?",
      ],
    });
  }

  if (isYes(intake.releaseRequired)) {
    out.push({
      id: "release",
      title: "Release of claims",
      found: "Your severance requires signing a release.",
      meaning:
        "A release means you give up the right to sue the company over most things that happened during your employment, in exchange for the severance. " +
        "Some rights generally can't be waived, such as filing a charge with a government agency. Workers 40 and older get extra time to review and 7 days to revoke.",
      questions: [
        "Which claims does this release cover, and is there anything I should know about before giving them up?",
        "Is the release mutual (does the company also release claims against me)?",
        "If I'm 40 or older, does the agreement give me the review and revocation periods the law requires?",
      ],
    });
  }

  if (isYes(intake.nonCompete)) {
    out.push({
      id: "non-compete",
      title: "Non-compete",
      found: describe("The agreement includes a non-compete", intake.nonCompeteDuration),
      meaning:
        "A non-compete restricts working for competitors for a period after you leave. " +
        "How courts treat non-competes varies a lot by state, and several states ban or sharply limit them.",
      questions: [
        "Which jobs, companies and locations does this actually restrict, and for how long?",
        "How does my state's law treat a non-compete like this one?",
        "Is the company willing to remove or narrow it as part of the agreement?",
      ],
    });
  }

  if (isYes(intake.nonSolicit)) {
    out.push({
      id: "non-solicit",
      title: "Non-solicitation",
      found: "The agreement includes a non-solicitation clause.",
      meaning: "This usually limits recruiting former colleagues or pursuing the company's clients for a period after you leave.",
      questions: [
        "Does it cover only clients and employees I worked with, or everyone at the company?",
        "Does it stop people from contacting me on their own, or only me reaching out?",
      ],
    });
  }

  if (isYes(intake.nonDisparagement)) {
    out.push({
      id: "non-disparagement",
      title: "Non-disparagement",
      found: "The agreement includes a non-disparagement clause.",
      meaning: "This limits saying negative things about the company. Federal rules protect certain speech, such as talking about working conditions with coworkers or reporting to regulators.",
      questions: [
        "Is it mutual — will the company or its leaders also agree not to disparage me?",
        "What does it mean for reviews (e.g. Glassdoor) or what I tell future employers?",
      ],
    });
  }

  if (isYes(intake.confidentialityObligation)) {
    out.push({
      id: "confidentiality",
      title: "Confidentiality",
      found: "The agreement includes confidentiality obligations.",
      meaning: "Confidentiality clauses may cover company information, the terms of the agreement itself, or both.",
      questions: [
        "Can I discuss the agreement with my spouse, lawyer, and tax or financial advisor?",
        "Does it cover the agreement's terms, or only company information?",
      ],
    });
  }

  if (present(intake.cobraContributionDetails) || isYes(intake.cobraMentioned)) {
    out.push({
      id: "cobra",
      title: "Health coverage and COBRA",
      found: describe(intake.cobraContributionDetails ?? "COBRA is mentioned in your documents"),
      meaning:
        "Some agreements pay part or all of your COBRA premiums for a few months. COBRA lets you keep your employer plan, usually at full cost plus a 2% fee.",
      questions: [
        "How many months of COBRA premiums does the company pay, and does it pay the provider directly?",
        "What happens to that contribution if I start a new job with health coverage?",
      ],
    });
  }

  if (present(intake.proRatedBonus) || present(intake.bonusOwed) || present(intake.commissionOwed)) {
    out.push({
      id: "bonus",
      title: "Bonus and commission",
      found: describe(intake.proRatedBonusAmount ?? intake.proRatedBonus, intake.bonusOwed, intake.commissionOwed),
      meaning: "Agreements sometimes address a pro-rated bonus or commissions earned before your last day; others are silent, and the bonus or commission plan's own rules then apply.",
      questions: [
        "Will I receive a pro-rated bonus for this year, and when?",
        "Are commissions on deals I closed before my last day paid in full?",
      ],
    });
  }

  if (present(intake.equityType) || present(intake.unvestedEquity)) {
    out.push({
      id: "equity",
      title: "Equity",
      found: describe(intake.equityType, intake.unvestedEquity, intake.exerciseDeadline && `exercise by ${intake.exerciseDeadline}`),
      meaning:
        "Unvested equity is usually forfeited when you leave unless the agreement accelerates it. Vested options normally have a limited window to exercise.",
      questions: [
        "Does the agreement accelerate any vesting?",
        "What is my exact exercise deadline for vested options, and can it be extended?",
      ],
    });
  }

  if (isYes(intake.outplacementProvided)) {
    out.push({
      id: "outplacement",
      title: "Outplacement services",
      found: describe("Outplacement is offered", intake.outplacementDetails),
      meaning: "Outplacement is career coaching and job-search support paid for by your employer, usually for a few months.",
      questions: ["When does access start and end, and can I take cash instead if I don't use it?"],
    });
  }

  if (present(intake.returnEquipmentDeadline)) {
    out.push({
      id: "equipment",
      title: "Returning company property",
      found: `Return by ${intake.returnEquipmentDeadline}`,
      meaning: "Agreements often require returning equipment and data, and sometimes make severance depend on it.",
      questions: ["How should I return the equipment, and can I get a receipt?", "Can I copy personal files (photos, contacts) first?"],
    });
  }

  if (present(intake.governingLaw)) {
    out.push({
      id: "governing-law",
      title: "Governing law",
      found: intake.governingLaw!,
      meaning: "This says which state's law applies to the agreement. It affects things like how non-competes and releases are treated.",
      questions: ["Is the governing state the one I live and work in? If not, how does that affect me?"],
    });
  }

  return out;
}

/** The two terms explained without a pass, the same two the free agreement preview explains. */
const FREE_CLAUSE_IDS = new Set(["payment", "release"]);

/**
 * Splits terms into those explained in full and those that need the pass. Locked terms still
 * show what was found, so dates in them (an exercise or return-by date) stay free.
 */
export function splitByAccess(
  clauses: ClauseExplanation[],
  hasPass: boolean,
): { explained: ClauseExplanation[]; locked: Pick<ClauseExplanation, "id" | "title" | "found">[] } {
  if (hasPass) return { explained: clauses, locked: [] };
  return {
    explained: clauses.filter((c) => FREE_CLAUSE_IDS.has(c.id)),
    locked: clauses.filter((c) => !FREE_CLAUSE_IDS.has(c.id)).map(({ id, title, found }) => ({ id, title, found })),
  };
}

/** General questions worth bringing to an employment lawyer, whatever the agreement says. */
export const GENERAL_LAWYER_QUESTIONS = [
  "Is there anything in this agreement that's unusual for someone in my role and state?",
  "What am I giving up by signing, and what do I get that I wouldn't get otherwise?",
  "Is there anything I should ask the company to change or clarify before I sign?",
  "Does anything here affect my unemployment benefits?",
];

/**
 * Maps raw document-analysis fields (before they're saved as an intake) to the intake
 * shape `explainClauses` reads, so the quick-start upload can explain terms immediately.
 */
export function intakeFromExtractedFields(
  fields: Partial<Record<keyof ExtractedLayoffData, { value: string | null } | undefined>> | null | undefined,
): Intake {
  if (!fields) return {};
  const v = (k: keyof ExtractedLayoffData) => fields[k]?.value ?? null;
  // Analysis booleans arrive as "true"/"false"; the intake uses "yes"/"no".
  const yn = (k: keyof ExtractedLayoffData) => {
    const x = v(k);
    return x === "true" ? "yes" : x === "false" ? "no" : x;
  };
  return {
    severanceAmount: v("severanceAmount"),
    severanceOffered: yn("severanceOffered"),
    severancePaymentType: v("severancePaymentType"),
    severanceSignDeadline: v("severanceSignDeadline"),
    releaseRequired: yn("releaseRequired"),
    nonCompete: yn("nonCompeteMentioned"),
    nonCompeteDuration: v("nonCompeteDuration"),
    nonSolicit: yn("nonSolicitMentioned"),
    nonDisparagement: yn("nonDisparagement"),
    confidentialityObligation: yn("confidentialityMentioned"),
    cobraMentioned: yn("cobraMentioned"),
    cobraContributionDetails: v("cobraContributionDetails"),
    proRatedBonus: yn("proRatedBonusMentioned"),
    proRatedBonusAmount: v("proRatedBonusAmount"),
    unvestedEquity: v("unvestedEquityAmount"),
    exerciseDeadline: v("exerciseDeadline"),
    outplacementProvided: yn("outplacementMentioned"),
    outplacementDetails: [v("outplacementVendor"), v("outplacementDuration")].filter(Boolean).join(", ") || null,
    returnEquipmentDeadline: v("returnEquipmentDeadline"),
    governingLaw: v("governingLaw"),
  };
}
