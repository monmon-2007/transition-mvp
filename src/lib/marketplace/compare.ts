import type { CoverageComparison, Eligibility, MarketplacePlan, PlanSummary } from "./types";

/**
 * Pure comparison logic, kept separate from the API client so it can be tested.
 * Compares; never recommends a plan. Choosing a plan is the user's decision.
 */

const METALS = ["Catastrophic", "Bronze", "Expanded Bronze", "Silver", "Gold", "Platinum"] as const;

/** Monthly premium after the estimated tax credit (never below zero). */
export function afterCredit(plan: MarketplacePlan): number {
  const value = plan.premium_w_credit ?? plan.premium;
  return Math.max(0, Math.round(value * 100) / 100);
}

function individualAmount(list: { amount: number; individual?: boolean; family?: boolean }[] | undefined): number | null {
  if (!list || list.length === 0) return null;
  const individual = list.find((d) => d.individual) ?? list[0];
  return typeof individual.amount === "number" ? individual.amount : null;
}

export function summarizePlan(plan: MarketplacePlan): PlanSummary {
  return {
    id: plan.id,
    name: plan.name,
    issuer: plan.issuer?.name ?? "",
    metal: plan.metal_level,
    type: plan.type,
    monthly: afterCredit(plan),
    monthlyBeforeCredit: Math.round(plan.premium * 100) / 100,
    deductible: individualAmount(plan.deductibles),
    outOfPocketMax: individualAmount(plan.moops),
    rating: plan.quality_rating?.available ? plan.quality_rating.global_rating ?? null : null,
    hsaEligible: !!plan.hsa_eligible,
  };
}

/** Normalizes "Expanded Bronze" into Bronze for the by-metal summary. */
function metalKey(metal: string): keyof CoverageComparison["cheapestByMetal"] | null {
  if (metal.startsWith("Bronze") || metal === "Expanded Bronze") return "Bronze";
  return (["Silver", "Gold", "Platinum", "Catastrophic"] as const).find((m) => m === metal) ?? null;
}

export function buildComparison(args: {
  year: number;
  state: string;
  countyName: string;
  eligibility: Eligibility[];
  plans: MarketplacePlan[];
  cobraMonthly: number | null;
  includePlans: boolean;
}): CoverageComparison {
  const { plans, cobraMonthly } = args;
  const monthlyTaxCredit = Math.round(args.eligibility.reduce((sum, e) => Math.max(sum, e.aptc ?? 0), 0));
  const likelyMedicaid = args.eligibility.some((e) => e.is_medicaid_chip);
  const csr = args.eligibility.find((e) => e.csr)?.csr;

  const sorted = [...plans].sort((a, b) => afterCredit(a) - afterCredit(b));
  const cheapestPlan = sorted[0];
  const cheapest = cheapestPlan ? { monthly: afterCredit(cheapestPlan), metal: cheapestPlan.metal_level } : null;

  const cheapestByMetal: CoverageComparison["cheapestByMetal"] = {};
  for (const plan of sorted) {
    const key = metalKey(plan.metal_level);
    if (key && cheapestByMetal[key] === undefined) cheapestByMetal[key] = afterCredit(plan);
  }

  const monthlySavings =
    cobraMonthly && cobraMonthly > 0 && cheapest ? Math.max(0, Math.round(cobraMonthly - cheapest.monthly)) : null;

  return {
    supported: true,
    year: args.year,
    state: args.state,
    countyName: args.countyName,
    monthlyTaxCredit,
    likelyMedicaid,
    csr,
    cobraMonthly: cobraMonthly && cobraMonthly > 0 ? cobraMonthly : null,
    cheapest,
    cheapestByMetal,
    monthlySavings,
    planCount: plans.length,
    plans: args.includePlans ? sorted.map(summarizePlan) : undefined,
  };
}

/**
 * Coverage after losing job-based insurance usually starts the first of the next month,
 * so plans come from that month's plan year (a December layoff shops next year's plans).
 */
export function coverageYear(today: Date = new Date()): number {
  return today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear();
}

export { METALS };
