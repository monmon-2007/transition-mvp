import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkFeatureAccess, getSubscription } from "@/lib/checkSubscription";
import {
  countiesByZip,
  eligibilityEstimates,
  isSearchable,
  MarketplaceError,
  marketplaceConfigured,
  searchPlans,
  stateInfo,
} from "@/lib/marketplace/client";
import { buildComparison, coverageYear } from "@/lib/marketplace/compare";
import type { Household, UnsupportedState } from "@/lib/marketplace/types";

/**
 * COBRA vs Marketplace comparison using HealthCare.gov's plan data.
 * Everyone signed in gets the summary (tax credit, cheapest price, savings vs COBRA);
 * the plan-by-plan list needs the Transition Pass. Nothing here is stored.
 */

const Body = z.object({
  zip: z.string().regex(/^\d{5}$/, "Enter a 5-digit ZIP code"),
  /** Needed when a ZIP code spans several counties. */
  countyFips: z.string().regex(/^\d{5}$/).optional(),
  income: z.number().min(0).max(10_000_000),
  people: z
    .array(z.object({ age: z.number().int().min(0).max(120), usesTobacco: z.boolean().default(false) }))
    .min(1)
    .max(10),
  cobraMonthly: z.number().min(0).max(50_000).nullable().optional(),
});

export async function POST(req: NextRequest) {
  const sub = await getSubscription();
  if (!sub) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!marketplaceConfigured()) {
    return NextResponse.json({ error: "Plan comparison isn't available right now." }, { status: 503 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  }
  const { zip, countyFips, income, people, cobraMonthly } = parsed.data;

  try {
    const counties = await countiesByZip(zip);
    if (counties.length === 0) {
      return NextResponse.json({ error: "We couldn't find that ZIP code." }, { status: 400 });
    }
    const county = countyFips ? counties.find((c) => c.fips === countyFips) : counties.length === 1 ? counties[0] : null;
    if (!county) {
      // The ZIP code crosses county lines: ask which one.
      return NextResponse.json({ needsCounty: true, counties: counties.map((c) => ({ fips: c.fips, name: c.name })) });
    }

    const state = await stateInfo(county.state);
    if (!isSearchable(state)) {
      const unsupported: UnsupportedState = {
        supported: false,
        state: state.name ?? county.state,
        exchangeName: state.hix_name,
        exchangeUrl: state.hix_url,
      };
      return NextResponse.json(unsupported);
    }

    const year = coverageYear();
    const place = { countyfips: county.fips, state: county.state, zipcode: zip };
    const household: Household = {
      income,
      people: people.map((p) => ({ age: p.age, aptc_eligible: true, uses_tobacco: p.usesTobacco })),
    };

    const [eligibility, plans] = await Promise.all([
      eligibilityEstimates(household, place, year),
      searchPlans(household, place, year),
    ]);
    const access = await checkFeatureAccess("coverageComparison");

    return NextResponse.json(
      buildComparison({
        year,
        state: county.state,
        countyName: county.name,
        eligibility,
        plans,
        cobraMonthly: cobraMonthly ?? null,
        includePlans: access.allowed,
      }),
    );
  } catch (err) {
    console.error("Coverage comparison failed:", err);
    const status = err instanceof MarketplaceError && err.status === 400 ? 400 : 502;
    return NextResponse.json(
      { error: status === 400 ? "HealthCare.gov couldn't use those details. Check them and try again." : "HealthCare.gov isn't responding right now. Please try again in a minute." },
      { status },
    );
  }
}
