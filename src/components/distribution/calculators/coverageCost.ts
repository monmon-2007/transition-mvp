/**
 * COBRA vs. Marketplace cost, from prices the visitor enters. It adds up; it never recommends.
 * Live plan prices stay in the signed-in comparison (src/components/money/CoverageComparison.tsx),
 * which calls HealthCare.gov with our key.
 */

export type CoverageCostInput = {
  cobraMonthly: number;
  /** After any tax credit. */
  marketplaceMonthly: number;
  /** Months needed before the plan year ends. */
  months: number;
  cobraOutOfPocketMax?: number | null;
  /** Already paid toward the old plan's out-of-pocket maximum this plan year. */
  cobraPaidSoFar?: number | null;
  marketplaceOutOfPocketMax?: number | null;
};

export type CostPair = { cobra: number; marketplace: number };

export type CoverageCostResult = {
  premiums: CostPair;
  /** Premiums plus the most each plan could charge for covered care; null without both maximums. */
  highCare: CostPair | null;
};

export function compareCoverageCost(i: CoverageCostInput): CoverageCostResult {
  const premiums = { cobra: i.cobraMonthly * i.months, marketplace: i.marketplaceMonthly * i.months };
  if (i.cobraOutOfPocketMax == null || i.marketplaceOutOfPocketMax == null) return { premiums, highCare: null };
  return {
    premiums,
    highCare: {
      cobra: premiums.cobra + Math.max(0, i.cobraOutOfPocketMax - (i.cobraPaidSoFar ?? 0)),
      // A new plan starts from zero.
      marketplace: premiums.marketplace + i.marketplaceOutOfPocketMax,
    },
  };
}

/**
 * Income limits for the premium tax credit. From 2026 the credit again stops above 400% of the
 * poverty line (26 U.S.C. § 36B(c)(1)); the 2021–2025 exception ended and no extension was law
 * when this was checked. A coverage year uses the guidelines in effect when its Open Enrollment
 * opened (26 C.F.R. § 1.36B-1(h)), so 2027 coverage uses the 2026 guidelines. Update each
 * November, or sooner if Congress changes the limit.
 */
export const TAX_CREDIT_LIMITS = {
  coverageYear: 2027,
  /** 2026 HHS guidelines, 48 contiguous states and D.C. */
  onePerson: 15_960,
  eachAdditional: 5_680,
  verifiedOn: "2026-12-23",
  sources: {
    statute: { label: "26 U.S.C. § 36B(c)(1)", url: "https://www.law.cornell.edu/uscode/text/26/36B" },
    guidelines: { label: "2026 federal poverty guidelines", url: "https://www.govinfo.gov/content/pkg/FR-2026-01-15/html/2026-00755.htm" },
    irs: {
      label: "IRS: Questions and answers on the Premium Tax Credit",
      url: "https://www.irs.gov/affordable-care-act/individuals-and-families/questions-and-answers-on-the-premium-tax-credit",
    },
  },
} as const;

export type TaxCreditCheck = { limit: number; floor: number; status: "above" | "within" | "below" };

export function checkTaxCreditIncome(householdSize: number, income: number): TaxCreditCheck {
  const floor = TAX_CREDIT_LIMITS.onePerson + TAX_CREDIT_LIMITS.eachAdditional * (Math.max(1, Math.round(householdSize)) - 1);
  const limit = floor * 4;
  return { limit, floor, status: income > limit ? "above" : income < floor ? "below" : "within" };
}
