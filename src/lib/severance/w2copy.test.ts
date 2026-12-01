import { describe, expect, it } from "vitest";
import {
  BUY_BUTTON_NOTE, CHECKOUT_SUBMIT_NOTE, HARDSHIP_LINK_COPY, LAWYER_ANCHOR, PLANS, PRICE_STRING, RECEIPT_NOTE,
} from "@/lib/pricing";
import * as copy from "./copy";
import { CLAUSE_LIBRARY, GENERAL_QUESTIONS, ITEMS_SOMETIMES_DISCUSSED, LOCATOR_TOPICS } from "./clauseLibrary";

describe("approved price strings (report edge 4)", () => {
  it("are the approved words exactly", () => {
    expect(PRICE_STRING).toBe("$59 one-time (USD) · 90 days of access · no subscription, no auto-renew · 14-day full refund");
    expect(BUY_BUTTON_NOTE).toBe("14-day full refund. One click in your account, no questions asked.");
    expect(CHECKOUT_SUBMIT_NOTE).toBe("One-time $59. No subscription. 14-day full refund.");
    expect(RECEIPT_NOTE).toBe("Changed your mind? Refunds take one click for 14 days. Banks usually show the credit in 5–10 business days.");
    expect(LAWYER_ANCHOR).toContain("$240–$1,200 (average about $570 in ContractsCounsel bids, Oct 2026)");
    expect(HARDSHIP_LINK_COPY).toBe("Can't afford $59 right now? Ask for a free pass. We grant a limited number each month.");
  });
});

describe("approved preview and locator copy (report edges 7, 11, 26)", () => {
  it("fills only the braces", () => {
    expect(copy.fill(copy.P2_PREVIEW_CARD, { n_dates: 4, n_clauses: 11 })).toBe(
      "Free preview: 4 dates found and 2 of 11 clauses explained. Unlock all 11 explanations, questions to ask a lawyer and your lawyer-ready brief. $59 one-time · 90 days · no subscription · 14-day full refund.",
    );
    expect(copy.fill(copy.P1_DEADLINE_CARD, { deadline_label: "Sign-by date", date: "January 15, 2027", days_left: 12 })).toBe(
      "Sign-by date is January 15, 2027 (12 days from today). Understand every clause in your agreement before then.",
    );
    expect(copy.fill(copy.LOCATOR_RESULTS_HEADING, { topic: "Non-compete", n: 2 })).toBe('Your agreement mentions "Non-compete" in 2 places');
    // Unknown braces stay for the caller to render (the bar link).
    expect(copy.fill(copy.LOCATOR_DEFLECTION, { citations: "Section 7, page 3" })).toContain("{link}");
  });

  it("keeps the AI banner and the Texas-style line", () => {
    expect(copy.LOCATOR_BANNER).toContain("It is not a lawyer and does not give legal advice.");
    expect(copy.NOT_A_SUBSTITUTE).toBe("NovaPivots is not a substitute for the advice of an attorney.");
    expect(copy.BRIEF_FOOTER.startsWith("Prepared by you using NovaPivots software.")).toBe(true);
  });
});

/** Judgments no explainer, question or product line may contain. */
const VERDICT =
  /\b(risky|red flags?|unfair|overly broad|generous|below market|good deal|bad deal|you should|should (not )?sign|don't sign|(is|are) (not )?(un)?enforceable|lawyer-grade|risk score|standard (term|clause|agreement))\b/i;

describe("never-say audit", () => {
  const strings: string[] = [
    ...Object.values(copy as Record<string, unknown>).filter((v): v is string => typeof v === "string"),
    ...PLANS.flatMap((p) => [p.description, p.cta, ...p.features]),
    ...Object.values(CLAUSE_LIBRARY).flatMap((e) => [e.title, e.covers, ...e.questions]),
    ...GENERAL_QUESTIONS,
    ITEMS_SOMETIMES_DISCUSSED.intro,
    ...ITEMS_SOMETIMES_DISCUSSED.items,
    ITEMS_SOMETIMES_DISCUSSED.outro,
    PRICE_STRING, BUY_BUTTON_NOTE, LAWYER_ANCHOR,
  ];

  it("has no verdicts or banned product claims anywhere", () => {
    for (const s of strings) {
      expect(s, s).not.toMatch(VERDICT);
      for (const banned of copy.NEVER_SAY) expect(s, s).not.toMatch(banned);
    }
  });

  it("explains every clause type the backend can return, with questions", () => {
    const backendTypes = [
      "severance_payment", "final_pay_pto", "bonus_commission", "tax_withholding", "release_of_claims", "age_release_owbpa",
      "protected_rights", "review_period", "revocation", "non_compete", "non_solicitation", "confidentiality",
      "non_disparagement", "return_of_property", "cooperation", "clawback_repayment", "benefits_cobra", "equity",
      "outplacement", "reference_unemployment", "arbitration", "governing_law", "other",
    ];
    expect(Object.keys(CLAUSE_LIBRARY).sort()).toEqual([...backendTypes].sort());
    for (const t of backendTypes) expect(CLAUSE_LIBRARY[t as keyof typeof CLAUSE_LIBRARY].questions.length).toBeGreaterThan(0);
  });

  it("offers the sixteen topic chips the spec lists", () => {
    expect(LOCATOR_TOPICS).toHaveLength(16);
    for (const t of LOCATOR_TOPICS) for (const c of t.clauseTypes) expect(CLAUSE_LIBRARY[c]).toBeDefined();
  });
});
