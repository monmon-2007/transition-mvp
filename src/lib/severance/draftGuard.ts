/**
 * Guardrails for the severance-request email drafter. A drafted email is the most
 * "tailored document"-like thing in the product, so it may only make the polite asks the
 * user picked, in business terms: no legal claims, threats, rights talk or statements
 * about what the law requires or whether a term is enforceable. Anything else falls back
 * to the fixed template.
 */

/** The asks a user can pick. Nothing outside this list reaches the prompt. */
export const DRAFT_GOALS = {
  "additional-weeks": "additional weeks of severance pay",
  "extended-benefits": "extended health insurance coverage beyond the current period",
  "non-compete-removal": "removal or narrowing of the non-compete clause",
  "positive-reference": "a confirmed written reference or rehire-eligible status",
  "other": "a review of the overall terms",
} as const;

export type DraftGoal = keyof typeof DRAFT_GOALS;

export function pickGoals(goals: unknown): DraftGoal[] {
  if (!Array.isArray(goals)) return [];
  const known = goals.filter((g): g is DraftGoal => typeof g === "string" && g in DRAFT_GOALS);
  return [...new Set(known)];
}

/** Short plain text for prompt fields: no line breaks, capped length. */
export function cleanField(value: unknown, max = 80): string | null {
  if (typeof value !== "string") return null;
  const t = value.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
  return t ? t.slice(0, max) : null;
}

/**
 * Phrases a drafted email must not contain: legal claims, threats, rights or enforceability
 * talk, and fairness verdicts. Matched case-insensitively on word boundaries.
 */
const BLOCKED: RegExp[] = [
  /\b(attorney|lawyer|counsel|legal action|lawsuit|litigat\w*|sue|suing)\b/i,
  /\b(violat\w*|illegal|unlawful|breach\w*)\b/i,
  /\b(discriminat\w*|retaliat\w*|harass\w*|wrongful\w*)\b/i,
  /\b(ADEA|OWBPA|WARN Act|Title VII|ADA|FMLA|EEOC|NLRB)\b/,
  /\b(unenforceable|enforceable|enforceability|void)\b/i,
  /\b(my rights|legal rights|entitled|owed to me|I am owed|I'm owed|the law requires|required by law|legally required)\b/i,
  /\b(legal claims?|potential claims?|bring a claim|file a claim|file a complaint)\b/i,
  /\b(unfair|inadequate|below market|insulting|unacceptable)\b/i,
  /\b(or else|otherwise I will|I will have no choice|I reserve the right)\b/i,
];

/** The blocked phrases found in a draft (empty when it is fine to show). */
export function draftProblems(email: string): string[] {
  const found: string[] = [];
  for (const re of BLOCKED) {
    const m = email.match(re);
    if (m) found.push(m[0]);
  }
  return found;
}
