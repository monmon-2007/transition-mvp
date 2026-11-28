import type { County, Eligibility, Household, MarketplacePlan, Place, StateInfo } from "./types";
import { mockMarketplace } from "./mock";

/**
 * Server-side client for the CMS Marketplace API (HealthCare.gov). Import only from
 * server code (API routes): it reads MARKETPLACE_API_KEY.
 * The API key stays on the server. Keys expire every 60 days; CMS emails a new one.
 *
 * Local development without a key: set MARKETPLACE_MOCK=1 to use fixture data.
 */

const BASE = "https://marketplace.api.healthcare.gov/api/v1";
const TIMEOUT_MS = 10_000;
/** States whose plans are on HealthCare.gov, so plan search works. */
const SEARCHABLE: ReadonlySet<string> = new Set(["FFM", "FFMPartnership", "SupportedSBM"]);

export class MarketplaceError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function marketplaceConfigured(): boolean {
  return !!process.env.MARKETPLACE_API_KEY || mockEnabled();
}

function mockEnabled(): boolean {
  return process.env.MARKETPLACE_MOCK === "1" && process.env.NODE_ENV !== "production";
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const key = process.env.MARKETPLACE_API_KEY;
  if (!key) throw new MarketplaceError("Marketplace API key not configured", 503);
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`${BASE}${path}${sep}apikey=${encodeURIComponent(key)}`, {
    method: init?.method ?? "GET",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new MarketplaceError(`Marketplace API ${res.status}: ${text.slice(0, 200)}`, res.status);
  }
  return (await res.json()) as T;
}

export async function countiesByZip(zip: string): Promise<County[]> {
  if (mockEnabled()) return mockMarketplace.counties(zip);
  const data = await call<{ counties?: County[] }>(`/counties/by/zip/${encodeURIComponent(zip)}`);
  return data.counties ?? [];
}

export async function stateInfo(abbrev: string): Promise<StateInfo> {
  if (mockEnabled()) return mockMarketplace.state(abbrev);
  const data = await call<{ state?: StateInfo } & Partial<StateInfo>>(`/states/${encodeURIComponent(abbrev)}`);
  return (data.state ?? data) as StateInfo;
}

export function isSearchable(state: StateInfo): boolean {
  return SEARCHABLE.has(state.marketplace);
}

export async function eligibilityEstimates(household: Household, place: Place, year: number): Promise<Eligibility[]> {
  if (mockEnabled()) return mockMarketplace.eligibility(household);
  const data = await call<{ estimates?: Eligibility[] }>("/households/eligibility/estimates", {
    method: "POST",
    body: { household, place, year },
  });
  return data.estimates ?? [];
}

/** Fetches up to `maxPages` pages (10 plans each) sorted by premium. */
export async function searchPlans(household: Household, place: Place, year: number, maxPages = 3): Promise<MarketplacePlan[]> {
  if (mockEnabled()) return mockMarketplace.plans(household);
  const plans: MarketplacePlan[] = [];
  for (let page = 0; page < maxPages; page++) {
    const data = await call<{ plans?: MarketplacePlan[]; total?: number }>("/plans/search", {
      method: "POST",
      body: { household, place, market: "Individual", year, sort: "premium", order: "asc", offset: page * 10 },
    });
    plans.push(...(data.plans ?? []));
    if (!data.plans || data.plans.length < 10 || (data.total !== undefined && plans.length >= data.total)) break;
  }
  return plans;
}
