/**
 * Paying out earned vacation/PTO at separation (edge 24). Data: src/data/rules/state_pto.json.
 * "mandatory" ships only on a primary source (statute, regulation, court decision or state
 * labor department). Primary rows may carry `conditions` (inline) and a `note` (own line).
 */

import data from "@/data/rules/state_pto.json";
import { US_STATES } from "@/lib/usStates";
import type { Provenance, Tier } from "./provenance";
import { usd } from "./format";

export type PtoStatus = "mandatory" | "default_unless_forfeiture" | "policy" | "none" | "verify" | "conditional";

type Row = {
  status: PtoStatus;
  source?: "paycor";
  tier?: Tier;
  citation?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  verifiedOn?: string;
  conditions?: string;
  /** A sentence shown after the status line on primary rows (a state-specific qualification). */
  note?: string;
  conflict?: string;
  localOverride?: string;
};

const DATA = data as unknown as {
  meta: { sources: Record<string, { label: string; url: string; vendor: string; tier: Tier; verifiedOn: string }> };
  states: Record<string, Row>;
};

export type PtoResult = {
  state: string;
  stateName: string;
  status: PtoStatus;
  provenance: Provenance;
  /** Estimated payout (hours × final hourly rate), or null without both inputs. */
  amount: number | null;
  /** The approved sentences for this status, in order. */
  lines: string[];
};

/** Annual salary to an hourly rate on a 2,080-hour year. */
export function hourlyFromSalary(annualSalary: number): number {
  return annualSalary / 2080;
}

export function ptoEstimate(hours: number | null | undefined, hourlyRate: number | null | undefined): number | null {
  if (!hours || !hourlyRate || hours <= 0 || hourlyRate <= 0) return null;
  return Math.round(hours * hourlyRate);
}

export function ptoProvenance(state: string): Provenance | null {
  const code = state.toUpperCase();
  const row = DATA.states[code];
  if (!row) return null;
  const name = US_STATES[code] ?? code;
  if (row.source) {
    const shared = DATA.meta.sources[row.source];
    return {
      label: shared.label,
      url: shared.url,
      citation: `${name} wage law (not yet verified against the statute)`,
      tier: shared.tier,
      verifiedOn: shared.verifiedOn,
      vendor: shared.vendor,
    };
  }
  return {
    label: row.sourceLabel ?? name,
    url: row.sourceUrl ?? "",
    citation: row.citation ?? `${name} wage law`,
    tier: row.tier ?? "secondary",
    verifiedOn: row.verifiedOn ?? DATA.meta.sources.paycor.verifiedOn,
  };
}

export function ptoVerifiedDates(): string[] {
  return Object.keys(DATA.states).map((s) => ptoProvenance(s)!.verifiedOn);
}

export function ptoStatus(state: string | null | undefined): PtoStatus | null {
  if (!state) return null;
  return DATA.states[state.toUpperCase()]?.status ?? null;
}

export function computePto(
  state: string | null | undefined,
  opts: { hours?: number | null; hourlyRate?: number | null } = {},
): PtoResult | null {
  if (!state) return null;
  const code = state.toUpperCase();
  const row = DATA.states[code];
  if (!row) return null;
  const stateName = US_STATES[code] ?? code;
  const provenance = ptoProvenance(code)!;
  const amount = ptoEstimate(opts.hours, opts.hourlyRate);
  const lines: string[] = [];

  switch (row.status) {
    case "mandatory":
      lines.push(
        `${stateName} treats earned vacation as wages that must be paid at separation${row.conditions ? ` ${row.conditions}` : ""} (${provenance.citation}).` +
          (amount !== null ? ` If your accrued vacation is ${opts.hours} hours, a payout at your final rate would be about ${usd(amount)} (estimate).` : ""),
      );
      break;
    case "default_unless_forfeiture":
      lines.push("Payout is generally owed unless your employer has a written policy saying it's forfeited. Check your handbook.");
      break;
    case "policy":
      lines.push("Whether unused PTO is paid out depends on your employer's written policy.");
      break;
    case "none":
      lines.push(`${stateName} has no state payout requirement; your employer's policy controls.`);
      break;
    case "verify":
      lines.push(`Sources disagree about ${stateName}'s rule. We're checking the statute; until then, check your handbook and your state labor department.`);
      break;
    case "conditional":
      lines.push(
        `Payroll guides list ${stateName} as generally requiring payout of earned vacation${row.conditions ? ` ${row.conditions}` : ""}. We're verifying this against the statute; until then, check your handbook and your state labor department.`,
      );
      break;
  }
  if (row.note) lines.push(row.note);
  if (row.status !== "mandatory" && amount !== null) {
    lines.push(`If it is paid out, ${opts.hours} hours at your final rate would be about ${usd(amount)} (estimate).`);
  }
  if (row.localOverride) lines.push(row.localOverride);

  return { state: code, stateName, status: row.status, provenance, amount, lines };
}
