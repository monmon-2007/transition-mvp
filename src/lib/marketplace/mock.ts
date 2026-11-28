import type { County, Eligibility, Household, MarketplacePlan, StateInfo } from "./types";

/**
 * Fixture data for local development without a Marketplace API key
 * (MARKETPLACE_MOCK=1, never in production). Numbers are made up but realistic.
 * ZIPs starting with 9 behave like a state-run exchange (California).
 */

const PLAN_TEMPLATES: { metal: string; type: string; base: number; deductible: number; moop: number; issuer: string }[] = [
  { metal: "Bronze", type: "HMO", base: 412, deductible: 7500, moop: 9450, issuer: "Ambetter" },
  { metal: "Expanded Bronze", type: "EPO", base: 438, deductible: 6800, moop: 9200, issuer: "Oscar" },
  { metal: "Silver", type: "HMO", base: 548, deductible: 4800, moop: 9100, issuer: "Ambetter" },
  { metal: "Silver", type: "PPO", base: 612, deductible: 3900, moop: 8700, issuer: "Blue Cross" },
  { metal: "Gold", type: "PPO", base: 701, deductible: 1500, moop: 7900, issuer: "Blue Cross" },
  { metal: "Platinum", type: "PPO", base: 865, deductible: 250, moop: 4000, issuer: "Aetna CVS Health" },
];

/** Older people pay more: roughly the ACA 3:1 age curve. */
function ageFactor(age: number): number {
  if (age < 21) return 0.65;
  return Math.min(3, 1 + Math.max(0, age - 21) * 0.045);
}

function monthlyCredit(household: Household): number {
  // Very rough: larger credits at lower income, none above ~$90k for one person.
  const perPersonCap = 90_000 + (household.people.length - 1) * 30_000;
  const share = Math.max(0, 1 - household.income / perPersonCap);
  return Math.round(share * 650 * household.people.length);
}

export const mockMarketplace = {
  counties(zip: string): County[] {
    if (zip.startsWith("9")) return [{ fips: "06075", name: "San Francisco County", state: "CA", zipcode: zip }];
    return [{ fips: "48453", name: "Travis County", state: "TX", zipcode: zip }];
  },
  state(abbrev: string): StateInfo {
    return abbrev === "CA"
      ? { abbrev, name: "California", marketplace: "SBM", hix_name: "Covered California", hix_url: "https://www.coveredca.com" }
      : { abbrev, name: "Texas", marketplace: "FFM" };
  },
  eligibility(household: Household): Eligibility[] {
    const credit = monthlyCredit(household);
    const medicaid = household.income < 20_000;
    return household.people.map(() => ({ aptc: credit, is_medicaid_chip: medicaid }));
  },
  plans(household: Household): MarketplacePlan[] {
    const factor = household.people.reduce((sum, p) => sum + ageFactor(p.age), 0);
    const credit = monthlyCredit(household);
    return PLAN_TEMPLATES.map((t, i) => {
      const premium = Math.round(t.base * factor);
      return {
        id: `MOCK${String(i).padStart(10, "0")}`,
        name: `${t.issuer} ${t.metal} ${t.type}`,
        issuer: { name: t.issuer },
        metal_level: t.metal,
        type: t.type,
        premium,
        premium_w_credit: Math.max(0, premium - credit),
        deductibles: [{ amount: t.deductible, individual: true }],
        moops: [{ amount: t.moop, individual: true }],
        quality_rating: { available: true, global_rating: 3 + (i % 3) },
        hsa_eligible: t.metal.includes("Bronze"),
      };
    });
  },
};
