import { describe, expect, it } from "vitest";
import { afterCredit, buildComparison, coverageYear, summarizePlan } from "./compare";
import { mockMarketplace } from "./mock";
import type { MarketplacePlan } from "./types";

const plan = (over: Partial<MarketplacePlan>): MarketplacePlan => ({
  id: "P1", name: "Plan", issuer: { name: "Issuer" }, metal_level: "Silver", type: "HMO", premium: 500, ...over,
});

const base = { year: 2027, state: "TX", countyName: "Travis County", includePlans: false };

describe("buildComparison", () => {
  it("finds the cheapest after-credit plan and the savings against COBRA", () => {
    const result = buildComparison({
      ...base,
      eligibility: [{ aptc: 300, is_medicaid_chip: false }],
      plans: [plan({ id: "a", premium: 600, premium_w_credit: 300 }), plan({ id: "b", metal_level: "Bronze", premium: 400, premium_w_credit: 100 })],
      cobraMonthly: 850,
    });
    expect(result.cheapest).toEqual({ monthly: 100, metal: "Bronze" });
    expect(result.monthlySavings).toBe(750);
    expect(result.monthlyTaxCredit).toBe(300);
    expect(result.cheapestByMetal).toEqual({ Bronze: 100, Silver: 300 });
  });

  it("gives no savings figure without a COBRA price, and never a negative one", () => {
    const noCobra = buildComparison({ ...base, eligibility: [], plans: [plan({})], cobraMonthly: null });
    expect(noCobra.monthlySavings).toBeNull();
    const cheapCobra = buildComparison({ ...base, eligibility: [], plans: [plan({ premium: 900 })], cobraMonthly: 200 });
    expect(cheapCobra.monthlySavings).toBe(0);
  });

  it("includes the plan list only when allowed", () => {
    const args = { ...base, eligibility: [], plans: [plan({}), plan({ id: "P2", premium: 300 })], cobraMonthly: 700 };
    expect(buildComparison(args).plans).toBeUndefined();
    const withPlans = buildComparison({ ...args, includePlans: true });
    expect(withPlans.plans!.map((p) => p.id)).toEqual(["P2", "P1"]);
    expect(withPlans.planCount).toBe(2);
  });

  it("flags likely Medicaid eligibility", () => {
    const r = buildComparison({ ...base, eligibility: [{ aptc: 0, is_medicaid_chip: true }], plans: [], cobraMonthly: 700 });
    expect(r.likelyMedicaid).toBe(true);
    expect(r.cheapest).toBeNull();
  });

  it("groups Expanded Bronze with Bronze", () => {
    const r = buildComparison({ ...base, eligibility: [], plans: [plan({ metal_level: "Expanded Bronze", premium: 250 })], cobraMonthly: null });
    expect(r.cheapestByMetal.Bronze).toBe(250);
  });
});

describe("helpers", () => {
  it("falls back to the full premium when there's no credit, never below zero", () => {
    expect(afterCredit(plan({ premium: 410 }))).toBe(410);
    expect(afterCredit(plan({ premium: 410, premium_w_credit: -20 }))).toBe(0);
  });

  it("summarizes deductibles and out-of-pocket maximums", () => {
    const s = summarizePlan(plan({ deductibles: [{ amount: 9000, family: true }, { amount: 4500, individual: true }], moops: [{ amount: 9200, individual: true }] }));
    expect(s.deductible).toBe(4500);
    expect(s.outOfPocketMax).toBe(9200);
    expect(s.rating).toBeNull();
  });

  it("uses next year's plans for coverage starting in January", () => {
    expect(coverageYear(new Date(2026, 11, 5))).toBe(2027);
    expect(coverageYear(new Date(2026, 5, 5))).toBe(2026);
  });

  it("mock data treats California as a state-run exchange", () => {
    expect(mockMarketplace.state("CA").marketplace).toBe("SBM");
  });
});
