/**
 * Federal figures by tax or payment year (edges 1, 6, 13, 23). Data: src/data/rules/tax_params.json,
 * refreshed each January (Pub 15, IRS due dates, AMT) and October–November (HSA, FSA).
 */

import data from "@/data/rules/tax_params.json";
import { parseDate } from "@/lib/deadlines/dates";
import type { Provenance, Tier } from "./provenance";

type Sourced = { sourceLabel: string; sourceUrl: string; citation?: string; tier: Tier; verifiedOn: string; vendor?: string };

export type YearParams = {
  withholding: Sourced & {
    supplementalRate: number;
    supplementalMandatoryRate: number;
    supplementalMandatoryThreshold: number;
    socialSecurityRate: number;
    socialSecurityWageBase: number;
    medicareRate: number;
    additionalMedicareRate: number;
    additionalMedicareThreshold: number;
  };
  returnDue: { date: string; extended: string; published: boolean; note: string; verifiedOn: string };
  amt: Sourced & { exemptionSingle: number; exemptionJoint: number; phaseoutSingle: number; phaseoutJoint: number };
  hsa: Sourced & { selfOnly: number; family: number };
  fsa: Sourced & { health: number; carryover: number; dependentCare: number };
};

const DATA = data as unknown as { meta: { latestWithholdingYear: number }; years: Record<string, YearParams> };

export const LATEST_TAX_YEAR = DATA.meta.latestWithholdingYear;

/** The figures for a year, falling back to the latest year we have. */
export function taxYear(year: number | null | undefined): { year: number; params: YearParams; isFallback: boolean } {
  const wanted = year ?? LATEST_TAX_YEAR;
  const params = DATA.years[String(wanted)];
  if (params) return { year: wanted, params, isFallback: false };
  return { year: LATEST_TAX_YEAR, params: DATA.years[String(LATEST_TAX_YEAR)], isFallback: true };
}

export function toProvenance(s: Sourced): Provenance {
  return {
    label: s.sourceLabel,
    url: s.sourceUrl,
    citation: s.citation ?? s.sourceLabel,
    tier: s.tier,
    verifiedOn: s.verifiedOn,
    vendor: s.vendor ?? null,
  };
}

/**
 * Federal return due dates for a tax year. Years we haven't loaded use the statutory
 * April 15 / October 15 of the next year, which is never later than the IRS date
 * (the IRS only ever moves a weekend date later).
 */
export function returnDueDates(taxYearNumber: number): { date: Date; extended: Date; published: boolean; loaded: boolean } {
  const loaded = DATA.years[String(taxYearNumber)]?.returnDue;
  if (loaded) {
    return { date: parseDate(loaded.date)!, extended: parseDate(loaded.extended)!, published: loaded.published, loaded: true };
  }
  return {
    date: new Date(Date.UTC(taxYearNumber + 1, 3, 15)),
    extended: new Date(Date.UTC(taxYearNumber + 1, 9, 15)),
    published: false,
    loaded: false,
  };
}

export function taxVerifiedDates(): string[] {
  return Object.values(DATA.years).flatMap((y) => [y.withholding.verifiedOn, y.returnDue.verifiedOn, y.amt.verifiedOn, y.hsa.verifiedOn, y.fsa.verifiedOn]);
}
