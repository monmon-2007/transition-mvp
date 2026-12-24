/**
 * The public example: a made-up severance agreement and what NovaPivots returned for it. The
 * dates, quotes and one-line restatements are the product's own output for this text, copied from
 * a real upload on EXAMPLE_READ_ON; don't hand-edit them to read better. Explanations and
 * questions come from the clause library, as they do in the app. The test checks every quote
 * against the text below.
 */
import { explainerFor } from "./clauseLibrary";
import type { AgreementDeadline, UnlockedClause } from "./types";

/** The day the agreement below was uploaded and read. */
export const EXAMPLE_READ_ON = "2026-12-24";

export const EXAMPLE_PARTIES = { employer: "Example Robotics, Inc.", employee: "Jordan Sample" };

export const EXAMPLE_INTRO = `This Agreement is between ${EXAMPLE_PARTIES.employer} (the "Company") and ${EXAMPLE_PARTIES.employee} ("Employee").`;

export const EXAMPLE_SECTIONS: { heading: string; text: string }[] = [
  { heading: "Separation Date", text: "Employee's employment ends on January 15, 2027." },
  { heading: "Severance Payment", text: "If Employee signs and does not revoke this Agreement, the Company will pay Employee $24,000, less applicable withholdings, in a lump sum within 30 days after the Effective Date." },
  { heading: "Health Coverage", text: "Employee's active health coverage ends on January 31, 2027. Employee may then elect continuation coverage under COBRA. The Company will pay the COBRA premium through April 30, 2027." },
  { heading: "Release of Claims", text: "Employee releases the Company from any and all claims arising out of Employee's employment or its termination, to the extent permitted by law." },
  { heading: "Time to Consider and Revoke", text: "Employee has until March 1, 2027 to consider this Agreement. Employee may revoke it within 7 days after signing. It becomes effective on the eighth day after signing (the \"Effective Date\")." },
  { heading: "Stock Options", text: "Employee may exercise vested stock options until April 15, 2027. Unvested options are cancelled on the Separation Date." },
  { heading: "Confidentiality", text: "Employee will keep the terms of this Agreement confidential, except from a spouse, attorney or tax advisor." },
  { heading: "Non-Solicitation", text: "For 12 months after the Separation Date, Employee will not solicit the Company's employees to leave their employment." },
  { heading: "Return of Property", text: "Employee will return all Company property by January 22, 2027." },
  { heading: "Governing Law", text: "This Agreement is governed by the laws of the State of New York." },
];

export const EXAMPLE_HEADER = {
  governingLaw: "State of New York",
  consideration: {
    amount: "$24,000",
    currency: "USD",
    schedule: "Lump sum, less applicable withholdings, within 30 days after the Effective Date, if Employee signs and does not revoke the Agreement",
  },
};

const date = (label: string, dateOrRule: string, iso: string | null, sourceQuote: string): AgreementDeadline => ({
  label, dateOrRule, date: iso, sourceQuote, sourcePage: 1, quoteVerified: true, confidence: "high",
});

export const EXAMPLE_DATES: AgreementDeadline[] = [
  date("Separation date", "Employee's employment ends on January 15, 2027", "2027-01-15", "Employee's employment ends on January 15, 2027."),
  date("First severance payment", "within 30 days after the Effective Date", null, "the Company will pay Employee $24,000, less applicable withholdings, in a lump sum within 30 days after the Effective Date."),
  date("Active health coverage ends", "January 31, 2027", "2027-01-31", "Employee's active health coverage ends on January 31, 2027."),
  date("COBRA premium payment end", "The Company will pay the COBRA premium through April 30, 2027", "2027-04-30", "The Company will pay the COBRA premium through April 30, 2027."),
  date("Sign-by date", "Employee has until March 1, 2027 to consider this Agreement", "2027-03-01", "Employee has until March 1, 2027 to consider this Agreement."),
  date("Revocation period", "within 7 days after signing", null, "Employee may revoke it within 7 days after signing."),
  date("Effective Date", "on the eighth day after signing", null, "It becomes effective on the eighth day after signing (the \"Effective Date\")."),
  date("Stock option exercise deadline", "Employee may exercise vested stock options until April 15, 2027", "2027-04-15", "Employee may exercise vested stock options until April 15, 2027."),
  date("Unvested options cancelled", "Unvested options are cancelled on the Separation Date", null, "Unvested options are cancelled on the Separation Date."),
  date("Non-solicitation period", "For 12 months after the Separation Date", null, "For 12 months after the Separation Date, Employee will not solicit the Company's employees to leave their employment."),
  date("Return of property deadline", "by January 22, 2027", "2027-01-22", "Employee will return all Company property by January 22, 2027."),
];

const clause = (clauseType: string, title: string, category: string, section: number, quote: string, paraphrase: string): UnlockedClause => ({
  id: `example-${clauseType}`, clauseType, title, category, quote, paraphrase,
  section: `${section}. ${EXAMPLE_SECTIONS[section - 1].heading}`, page: 1, quoteVerified: true, confidence: "high", locked: false,
});

export const EXAMPLE_CLAUSES: UnlockedClause[] = [
  clause("other", "Separation date", "Other terms", 1, "Employee's employment ends on January 15, 2027.", "This section says Employee's employment ends on January 15, 2027."),
  clause("severance_payment", "Severance payment amount and timing", "Payment", 2, "If Employee signs and does not revoke this Agreement, the Company will pay Employee $24,000, less applicable withholdings, in a lump sum within 30 days after the Effective Date.", "This section says that if Employee signs and does not revoke the Agreement, the Company will pay $24,000, less applicable withholdings, as a lump sum within 30 days after the Effective Date."),
  clause("benefits_cobra", "Health coverage and COBRA", "Benefits and equity", 3, "Employee's active health coverage ends on January 31, 2027. Employee may then elect continuation coverage under COBRA. The Company will pay the COBRA premium through April 30, 2027.", "This section says Employee's active health coverage ends on January 31, 2027, Employee may elect COBRA continuation coverage, and the Company will pay the COBRA premium through April 30, 2027."),
  clause("release_of_claims", "Release of claims", "Release and rights", 4, "Employee releases the Company from any and all claims arising out of Employee's employment or its termination, to the extent permitted by law.", "This section says Employee releases the Company from any and all claims arising out of Employee's employment or its termination, to the extent permitted by law."),
  clause("review_period", "Time to consider the Agreement", "Timing", 5, "Employee has until March 1, 2027 to consider this Agreement.", "This section says Employee has until March 1, 2027 to consider the Agreement."),
  clause("revocation", "Right to revoke", "Timing", 5, "Employee may revoke it within 7 days after signing. It becomes effective on the eighth day after signing (the \"Effective Date\").", "This section says Employee may revoke the Agreement within 7 days after signing, and the Agreement becomes effective on the eighth day after signing."),
  clause("equity", "Stock options", "Benefits and equity", 6, "Employee may exercise vested stock options until April 15, 2027. Unvested options are cancelled on the Separation Date.", "This section says Employee may exercise vested stock options until April 15, 2027, and unvested options are cancelled on the Separation Date."),
  clause("confidentiality", "Confidentiality of terms", "Restrictions", 7, "Employee will keep the terms of this Agreement confidential, except from a spouse, attorney or tax advisor.", "This section says Employee will keep the terms of the Agreement confidential, except from a spouse, attorney or tax advisor."),
  clause("non_solicitation", "Employee non-solicitation", "Restrictions", 8, "For 12 months after the Separation Date, Employee will not solicit the Company's employees to leave their employment.", "This section says that for 12 months after the Separation Date, Employee will not solicit the Company's employees to leave their employment."),
  clause("return_of_property", "Return of company property", "Obligations", 9, "Employee will return all Company property by January 22, 2027.", "This section says Employee will return all Company property by January 22, 2027."),
  clause("governing_law", "Governing law", "Disputes and governing law", 10, "This Agreement is governed by the laws of the State of New York.", "This section says the Agreement is governed by the laws of the State of New York."),
];

export const exampleClause = (type: string): UnlockedClause => {
  const found = EXAMPLE_CLAUSES.find((c) => c.clauseType === type);
  if (!found) throw new Error(`No example clause of type ${type}`);
  return found;
};

/** Dates in the order they arrive; the ones that depend on when you sign come last. */
export const EXAMPLE_DATES_IN_ORDER = [...EXAMPLE_DATES].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));

/** The questions the example brief picks from the clauses, as a reader would by ticking them. */
const CHOSEN: [type: string, question: number][] = [
  ["release_of_claims", 0], ["severance_payment", 2], ["equity", 1], ["non_solicitation", 1],
];
export const EXAMPLE_QUESTIONS = CHOSEN.map(([type, n]) => explainerFor(type).questions[n]);
