import { describe, expect, it } from "vitest";
import { checkTaxCreditIncome, compareCoverageCost, TAX_CREDIT_LIMITS } from "./coverageCost";
import { monthsText, runsOutMonth, runwayMonths, runwayScenarios } from "./savingsRunway";

describe("Savings runway calculator", () => {
  it("divides savings and severance by the monthly shortfall", () => {
    expect(runwayMonths({ savings: 30_000, monthlySpending: 5_000 })).toBe(6);
    expect(runwayMonths({ savings: 30_000, severance: 18_000, monthlySpending: 6_000 })).toBe(8);
    expect(runwayMonths({ savings: 30_000, monthlySpending: 5_000, otherMonthlyIncome: 2_000 })).toBe(10);
  });

  it("counts unemployment only for the weeks it lasts", () => {
    // $600 × 26 weeks = $15,600 more to spend, and the money outlasts the benefits.
    expect(runwayMonths({ savings: 30_000, monthlySpending: 6_000, weeklyBenefit: 600, benefitWeeks: 26 })).toBeCloseTo(7.6, 5);
    // Runs out while benefits are still being paid: $3,000 ÷ ($6,000 − $2,600).
    expect(runwayMonths({ savings: 3_000, monthlySpending: 6_000, weeklyBenefit: 600, benefitWeeks: 26 })).toBeCloseTo(3_000 / 3_400, 5);
    // Benefits above spending build savings until they end: ($1,000 + $15,600) ÷ $2,000.
    expect(runwayMonths({ savings: 1_000, monthlySpending: 2_000, weeklyBenefit: 600, benefitWeeks: 26 })).toBeCloseTo(8.3, 5);
    // A benefit with no number of weeks isn't counted.
    expect(runwayMonths({ savings: 30_000, monthlySpending: 5_000, weeklyBenefit: 600 })).toBe(6);
  });

  it("never runs out when income covers spending, and handles zero savings", () => {
    expect(runwayMonths({ savings: 0, monthlySpending: 3_000, otherMonthlyIncome: 3_000 })).toBeNull();
    expect(runwayMonths({ savings: 0, monthlySpending: 3_000 })).toBe(0);
  });

  it("shows only the changes that apply", () => {
    const base = { savings: 30_000, monthlySpending: 5_000 };
    expect(runwayScenarios(base).map((s) => s.label)).toEqual(["Spend 10% less", "Spend 20% less"]);
    expect(runwayScenarios(base)[1].months).toBe(7.5);
    const all = runwayScenarios({ ...base, severance: 10_000, weeklyBenefit: 500, benefitWeeks: 26 });
    expect(all.map((s) => s.label)).toEqual(["Spend 10% less", "Spend 20% less", "No unemployment benefits", "No severance"]);
    expect(all[2].months).toBe(8);
  });

  it("rounds down and names the month", () => {
    expect(monthsText(7.69)).toBe("About 7.6 months");
    expect(monthsText(1)).toBe("About 1 month");
    expect(monthsText(0)).toBe("Less than 1 month");
    expect(monthsText(null)).toBe("Doesn't run out");
    expect(monthsText(121)).toBe("More than 10 years");
    const today = new Date(2026, 11, 23);
    expect(runsOutMonth(8, today)).toBe("August 2027");
    expect(runsOutMonth(0.2, today)).toBe("December 2026");
    expect(runsOutMonth(0.4, today)).toBe("January 2027");
    expect(runsOutMonth(9.95, today)).toBe("October 2027"); // the part month counts
    expect(runsOutMonth(null, today)).toBeNull();
  });
});

describe("COBRA vs. Marketplace calculator", () => {
  it("totals premiums, and adds care costs only with both maximums", () => {
    const base = { cobraMonthly: 850, marketplaceMonthly: 520, months: 3 };
    expect(compareCoverageCost(base)).toEqual({ premiums: { cobra: 2_550, marketplace: 1_560 }, highCare: null });
    expect(compareCoverageCost({ ...base, cobraOutOfPocketMax: 7_000 }).highCare).toBeNull();
    // What's already paid counts on COBRA; the new plan starts from zero.
    expect(compareCoverageCost({ ...base, cobraOutOfPocketMax: 7_000, cobraPaidSoFar: 6_000, marketplaceOutOfPocketMax: 7_000 }).highCare).toEqual({
      cobra: 3_550,
      marketplace: 8_560,
    });
    // Paying past the maximum never lowers the total below the premiums.
    expect(compareCoverageCost({ ...base, cobraOutOfPocketMax: 7_000, cobraPaidSoFar: 9_000, marketplaceOutOfPocketMax: 7_000 }).highCare!.cobra).toBe(2_550);
  });

  it("uses the 2026 guidelines for 2027 coverage, with a hard limit at 400%", () => {
    expect(TAX_CREDIT_LIMITS.coverageYear).toBe(2027);
    expect(checkTaxCreditIncome(1, 0).limit).toBe(63_840);
    expect(checkTaxCreditIncome(2, 0).floor).toBe(21_640);
    expect(checkTaxCreditIncome(4, 0).limit).toBe(132_000);
    expect(checkTaxCreditIncome(1, 63_840).status).toBe("within");
    expect(checkTaxCreditIncome(1, 63_841).status).toBe("above");
    expect(checkTaxCreditIncome(1, 15_959).status).toBe("below");
  });
});
