/**
 * Static, attorney-reviewable explainers keyed by clause type (report edges 7 and 26). They
 * are never generated per user: Claude only classifies a clause and quotes it; what that kind
 * of clause generally covers, and the questions to ask, come from here. No entry says whether
 * a term is fair, standard, risky or enforceable, or what the reader should do.
 *
 * Keys match the backend's ClauseType enum (com.transition.transition_svcs.preview.ClauseType).
 */

export type ClauseType =
  | "severance_payment" | "final_pay_pto" | "bonus_commission" | "tax_withholding"
  | "release_of_claims" | "age_release_owbpa" | "protected_rights"
  | "review_period" | "revocation"
  | "non_compete" | "non_solicitation" | "confidentiality" | "non_disparagement"
  | "return_of_property" | "cooperation" | "clawback_repayment"
  | "benefits_cobra" | "equity" | "outplacement"
  | "reference_unemployment" | "arbitration" | "governing_law" | "other";

export type ClauseExplainer = {
  title: string;
  category: string;
  /** What this kind of clause generally covers (general information). */
  covers: string;
  /** Questions you may want to ask a lawyer. */
  questions: string[];
};

export const CLAUSE_LIBRARY: Record<ClauseType, ClauseExplainer> = {
  severance_payment: {
    title: "Severance payment",
    category: "Payment",
    covers:
      "This kind of clause states what the employer will pay, in what form (a lump sum or salary continuation over several pay periods) and when. Payment is often conditioned on signing the agreement and letting any revocation period pass without revoking. Severance is generally taxed as wages, so withholding usually applies.",
    questions: [
      "When will the first payment arrive, and is it paid at once or over time?",
      "Is payment conditioned on anything besides signing, such as returning equipment or staying through a transition date?",
      "Does the amount include accrued PTO, a bonus or commissions, or are those paid separately?",
      "What happens to remaining payments if I start a new job?",
    ],
  },
  final_pay_pto: {
    title: "Final pay and PTO",
    category: "Payment",
    covers:
      "This kind of clause describes the final paycheck for time worked and, sometimes, accrued but unused paid time off. State laws set when final wages are due and whether unused vacation must be paid out, and some agreements confirm that those amounts were paid separately from severance.",
    questions: [
      "Does the agreement say my final wages and PTO were paid in full, and is that accurate?",
      "Is any PTO payout part of the severance amount or separate from it?",
      "What does my state require for final pay timing and PTO payout?",
    ],
  },
  bonus_commission: {
    title: "Bonus and commission",
    category: "Payment",
    covers:
      "This kind of clause addresses bonuses or commissions earned or partly earned before the last day. Agreements may provide a pro-rated bonus, confirm commissions on closed deals, or say nothing, in which case the bonus or commission plan's own terms usually control.",
    questions: [
      "Will I receive a pro-rated bonus for this year, and when?",
      "Are commissions on deals closed before my last day paid in full, and on what schedule?",
      "Does signing the agreement affect anything I'm owed under the bonus or commission plan?",
    ],
  },
  tax_withholding: {
    title: "Taxes and withholding",
    category: "Payment",
    covers:
      "This kind of clause says payments are subject to tax withholding and, often, that the employer makes no promise about the tax treatment. Severance paid as wages is usually subject to income tax withholding, Social Security and Medicare.",
    questions: [
      "How will the payment be reported (W-2 wages or otherwise)?",
      "Is withholding applied at the supplemental wage rate, and what does that mean for my total tax?",
    ],
  },
  release_of_claims: {
    title: "Release of claims",
    category: "Release and rights",
    covers:
      "A release means giving up the right to bring most legal claims against the employer about the employment and its end, in exchange for the severance. Releases usually list types of claims and laws. Some rights generally can't be waived, such as filing a charge with a government agency or claims that arise after signing.",
    questions: [
      "Which claims does this release cover, and is there anything I may have a claim about that I'd be giving up?",
      "Is the release mutual, so the company also releases claims against me?",
      "Which rights does the agreement say it doesn't waive?",
    ],
  },
  age_release_owbpa: {
    title: "Age discrimination release (ADEA and OWBPA)",
    category: "Release and rights",
    covers:
      "Federal law sets conditions for releasing age discrimination claims for workers 40 and older: the release must be written in plain language, refer to the Age Discrimination in Employment Act, advise consulting an attorney, give at least 21 days to consider (45 days in a group program) and 7 days to revoke after signing. In a group program the employer must also provide information about who was selected and who was not.",
    questions: [
      "Does the agreement give the consideration and revocation periods the law requires for my situation?",
      "If this is a group layoff, did I receive the list of job titles and ages the law requires?",
      "Does a change to the offer restart the consideration period?",
    ],
  },
  protected_rights: {
    title: "Protected rights",
    category: "Release and rights",
    covers:
      "This kind of clause lists rights the agreement doesn't take away, such as filing a charge with or talking to government agencies, testifying truthfully, or discussing working conditions. Federal and some state rules limit how far releases, confidentiality and non-disparagement clauses can reach.",
    questions: [
      "Which agencies and activities does the agreement say I can still contact or take part in?",
      "Does this section limit anything else in the agreement, such as confidentiality?",
    ],
  },
  review_period: {
    title: "Review period",
    category: "Timing",
    covers:
      "This kind of clause says how long you have to consider the agreement before signing, and sometimes that signing earlier is voluntary. If the time passes without a signature, the offer may lapse.",
    questions: [
      "What is the exact last day to sign, and does it count from when I received the agreement?",
      "What happens if the deadline passes without my signature?",
      "Can the deadline be extended, and how would that be confirmed in writing?",
    ],
  },
  revocation: {
    title: "Revocation period",
    category: "Timing",
    covers:
      "A revocation period lets you cancel the agreement for a short time after signing, often 7 days where an age discrimination release is included. The agreement usually becomes effective, and payment starts, only after this period ends without a revocation.",
    questions: [
      "How and to whom would I send a revocation, and by when?",
      "When does the agreement become effective, and when does payment start after that?",
    ],
  },
  non_compete: {
    title: "Non-compete",
    category: "Restrictions",
    covers:
      "A non-compete restricts working for competitors or starting a competing business for a period after leaving, sometimes within a geographic area. State laws on non-competes differ widely, and several states ban or sharply limit them.",
    questions: [
      "Which jobs, companies and locations does this restrict, and for how long?",
      "Was this restriction already in an earlier agreement, or is it new in this one?",
      "How does my state's law treat a restriction like this?",
    ],
  },
  non_solicitation: {
    title: "Non-solicitation",
    category: "Restrictions",
    covers:
      "A non-solicitation clause usually limits recruiting former coworkers or pursuing the employer's customers for a period after leaving. The wording decides whether it covers only people you reach out to or also people who contact you.",
    questions: [
      "Does it cover all employees and customers, or only those I worked with?",
      "Does it apply if a former coworker or customer contacts me first?",
      "How long does it last?",
    ],
  },
  confidentiality: {
    title: "Confidentiality",
    category: "Restrictions",
    covers:
      "Confidentiality clauses may cover the employer's business information, the terms of the agreement itself, or both. Many allow sharing the agreement's terms with a spouse, lawyer and tax or financial advisor, and some list other exceptions required by law.",
    questions: [
      "Who may I discuss the agreement with?",
      "Does it cover the agreement's terms, company information, or both?",
      "How long does the obligation last?",
    ],
  },
  non_disparagement: {
    title: "Non-disparagement",
    category: "Restrictions",
    covers:
      "A non-disparagement clause limits making negative statements about the employer, and sometimes its leaders and products. Some are mutual. Federal rules protect certain speech, such as discussing working conditions with coworkers or reporting to regulators.",
    questions: [
      "Is it mutual: will the company or named leaders also agree not to disparage me?",
      "What does it mean for online reviews or what I tell future employers?",
      "Which kinds of statements does the agreement say are still allowed?",
    ],
  },
  return_of_property: {
    title: "Return of company property",
    category: "Obligations",
    covers:
      "This kind of clause requires returning equipment, documents and data by a date, and sometimes confirming that no copies were kept. Some agreements make payment depend on it.",
    questions: [
      "How and by when should I return equipment, and can I get a receipt?",
      "Can I copy personal files, such as photos or contacts, before returning a device?",
      "Does payment depend on returning everything?",
    ],
  },
  cooperation: {
    title: "Cooperation",
    category: "Obligations",
    covers:
      "A cooperation clause asks you to help with a transition, an investigation or litigation after you leave. Agreements differ on whether time is limited and whether expenses or time are paid.",
    questions: [
      "How much time could this require, and over what period?",
      "Will I be reimbursed for expenses or paid for my time?",
    ],
  },
  clawback_repayment: {
    title: "Clawback and repayment",
    category: "Obligations",
    covers:
      "A clawback or repayment clause says when money already paid, such as severance, a bonus or relocation pay, would have to be returned, for example after breaking another term of the agreement.",
    questions: [
      "What events would require repayment, and of how much?",
      "Who decides whether a repayment event happened?",
    ],
  },
  benefits_cobra: {
    title: "Health benefits and COBRA",
    category: "Benefits and equity",
    covers:
      "This kind of clause says when employer health coverage ends and whether the employer pays part or all of COBRA premiums for some months. COBRA generally lets you keep the employer plan at up to 102% of its full cost, and losing coverage also opens a special enrollment period for Marketplace or a spouse's plan.",
    questions: [
      "On what date does my current coverage end?",
      "How many months of COBRA premiums does the company pay, and is it paid to the plan directly?",
      "What happens to that payment if I get coverage through a new job?",
    ],
  },
  equity: {
    title: "Equity and stock",
    category: "Benefits and equity",
    covers:
      "This kind of clause addresses stock options, RSUs or other equity: whether any vesting continues or accelerates, what is forfeited, and how long vested options can be exercised. The equity plan and grant documents usually set the details.",
    questions: [
      "Does any unvested equity vest or continue vesting?",
      "What is the exact last day to exercise vested options, and can it be extended?",
      "Does the agreement change anything in my grant documents?",
    ],
  },
  outplacement: {
    title: "Outplacement",
    category: "Benefits and equity",
    covers:
      "Outplacement is career coaching and job-search support paid for by the employer, usually for a few months and through a named provider.",
    questions: [
      "When does access start and end?",
      "Is there anything to do to activate it?",
    ],
  },
  reference_unemployment: {
    title: "References and unemployment",
    category: "Employment status",
    covers:
      "This kind of clause covers what the employer will say to future employers (for example dates of employment and title only) and sometimes whether it will contest an unemployment claim. Eligibility for unemployment benefits is decided by the state agency, not by the agreement.",
    questions: [
      "What exactly will the company tell reference checks, and who handles them?",
      "Does anything here affect an unemployment claim I file?",
    ],
  },
  arbitration: {
    title: "Arbitration and disputes",
    category: "Disputes and governing law",
    covers:
      "An arbitration clause sends disputes to a private arbitrator instead of a court, and may waive jury trials or class actions. It usually names the arbitration provider, the location and who pays the fees.",
    questions: [
      "Which disputes go to arbitration, and which can still go to court or an agency?",
      "Who pays the arbitration fees?",
      "Does an earlier arbitration agreement also apply?",
    ],
  },
  governing_law: {
    title: "Governing law",
    category: "Disputes and governing law",
    covers:
      "This says which state's law applies to the agreement and sometimes where disputes are heard. It can affect how terms such as a non-compete or a release are treated.",
    questions: [
      "Is the governing state the one I live and work in? If not, what does that change?",
    ],
  },
  other: {
    title: "Other term",
    category: "Other terms",
    covers:
      "Agreements also contain sections that say how the agreement itself works, such as the entire-agreement clause, severability, the effective date and signature requirements.",
    questions: [
      "Does this section change or replace anything in an earlier agreement I signed?",
    ],
  },
};

export function explainerFor(type: string | null | undefined): ClauseExplainer {
  return CLAUSE_LIBRARY[(type ?? "other") as ClauseType] ?? CLAUSE_LIBRARY.other;
}

/** General questions worth bringing to an employment lawyer, whatever the agreement says. */
export const GENERAL_QUESTIONS = [
  "What does signing give up, and what does it provide that I wouldn't receive otherwise?",
  "Does anything here affect my unemployment benefits?",
  "Is there anything I should ask the company to clarify in writing?",
];

/** Topic chips for Find in my agreement (keys match the backend's LocatorTopics). */
export const LOCATOR_TOPICS: { key: string; label: string; clauseTypes: ClauseType[] }[] = [
  { key: "non_compete", label: "Non-compete", clauseTypes: ["non_compete"] },
  { key: "non_solicit", label: "Non-solicitation", clauseTypes: ["non_solicitation"] },
  { key: "confidentiality", label: "Confidentiality", clauseTypes: ["confidentiality"] },
  { key: "non_disparagement", label: "Non-disparagement", clauseTypes: ["non_disparagement"] },
  { key: "release", label: "Release of claims", clauseTypes: ["release_of_claims"] },
  { key: "age_owbpa", label: "Age, ADEA and OWBPA", clauseTypes: ["age_release_owbpa"] },
  { key: "revocation", label: "Revocation", clauseTypes: ["revocation", "review_period"] },
  { key: "payment_schedule", label: "Severance payment schedule", clauseTypes: ["severance_payment"] },
  { key: "cobra_health", label: "COBRA and health coverage", clauseTypes: ["benefits_cobra"] },
  { key: "equity", label: "Equity, stock, RSUs and options", clauseTypes: ["equity"] },
  { key: "return_property", label: "Return of property", clauseTypes: ["return_of_property"] },
  { key: "cooperation", label: "Cooperation", clauseTypes: ["cooperation"] },
  { key: "clawback", label: "Clawback and repayment", clauseTypes: ["clawback_repayment"] },
  { key: "arbitration", label: "Arbitration", clauseTypes: ["arbitration"] },
  { key: "governing_law", label: "Governing law", clauseTypes: ["governing_law"] },
  { key: "reference_unemployment", label: "References and unemployment", clauseTypes: ["reference_unemployment"] },
];

/**
 * Static content for negotiation questions (report edge 26): a list of items, not advice.
 */
export const ITEMS_SOMETIMES_DISCUSSED = {
  intro: "Items people sometimes discuss with an employer before signing:",
  items: [
    "the amount or timing of severance pay",
    "months of COBRA premiums paid by the employer",
    "treatment of unvested equity or the window to exercise options",
    "the scope or length of a non-compete or non-solicitation clause",
    "an agreed reference or description of the departure",
    "whether release and non-disparagement terms apply to both sides",
    "outplacement services or the date to return property",
  ],
  outro: "Whether any of these fits your situation is a question for an employment lawyer.",
};
