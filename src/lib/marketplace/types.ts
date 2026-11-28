/**
 * Types for the CMS Marketplace API (https://developer.cms.gov/marketplace-api),
 * trimmed to the fields NovaPivots uses, plus our own comparison result.
 */

export type MarketplaceModel = "FFM" | "FFMPartnership" | "SBM" | "SupportedSBM";

export type Place = { countyfips: string; state: string; zipcode: string };

export type County = { fips: string; name: string; state: string; zipcode?: string };

export type StateInfo = {
  abbrev: string;
  name: string;
  marketplace: MarketplaceModel;
  hix_name?: string;
  hix_url?: string;
};

export type HouseholdPerson = {
  age: number;
  aptc_eligible: boolean;
  uses_tobacco: boolean;
  gender?: "Male" | "Female";
};

export type Household = {
  /** Projected yearly household income in dollars, for the coverage year. */
  income: number;
  people: HouseholdPerson[];
};

export type Eligibility = {
  /** Monthly advance premium tax credit. */
  aptc: number;
  csr?: string;
  is_medicaid_chip: boolean;
};

export type MarketplacePlan = {
  id: string;
  name: string;
  issuer: { name: string };
  metal_level: string;
  type: string;
  /** Full monthly premium. */
  premium: number;
  /** Monthly premium after the estimated tax credit. */
  premium_w_credit?: number;
  deductibles?: { amount: number; individual?: boolean; family?: boolean; type?: string }[];
  moops?: { amount: number; individual?: boolean; family?: boolean; type?: string }[];
  quality_rating?: { available?: boolean; global_rating?: number };
  hsa_eligible?: boolean;
};

/** What we show users. Plans are included only for pass holders. */
export type CoverageComparison = {
  supported: true;
  year: number;
  state: string;
  countyName: string;
  /** Estimated monthly tax credit for the household. */
  monthlyTaxCredit: number;
  likelyMedicaid: boolean;
  csr?: string;
  cobraMonthly: number | null;
  cheapest: { monthly: number; metal: string } | null;
  cheapestByMetal: Partial<Record<"Bronze" | "Silver" | "Gold" | "Platinum" | "Catastrophic", number>>;
  /** COBRA minus the cheapest after-credit plan, per month (null without a COBRA price). */
  monthlySavings: number | null;
  planCount: number;
  plans?: PlanSummary[];
};

export type UnsupportedState = {
  supported: false;
  state: string;
  exchangeName?: string;
  exchangeUrl?: string;
};

export type PlanSummary = {
  id: string;
  name: string;
  issuer: string;
  metal: string;
  type: string;
  monthly: number;
  monthlyBeforeCredit: number;
  deductible: number | null;
  outOfPocketMax: number | null;
  rating: number | null;
  hsaEligible: boolean;
};
