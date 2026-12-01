/**
 * Rule provenance: every rule and data row says where it came from, how strong that
 * source is, and when we last checked it. This is the substantiation behind every
 * accuracy claim the product makes, so keep it next to the rule it describes.
 */

export type Tier = "primary" | "secondary";

export type Provenance = {
  /** Human label, e.g. "IRS Publication 15 (2026)". */
  label: string;
  url: string;
  /** The statute, regulation or agency document the rule comes from. */
  citation: string;
  /** "primary": statute, regulation or agency page. "secondary": a vendor or law-firm summary. */
  tier: Tier;
  /** ISO date (YYYY-MM-DD) we last checked the source. */
  verifiedOn: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  /** Whose summary a secondary row rests on. */
  vendor?: string | null;
};

/** Shown under any secondary-tier rule. */
export function secondaryLine(p: { tier: Tier; vendor?: string | null }): string | null {
  if (p.tier !== "secondary") return null;
  return `Source: ${p.vendor ?? "a secondary"} summary; we're verifying this against the statute.`;
}

/** The display rule for every computed date. */
export function estimateLine(rule: string, citation?: string | null): string {
  return citation
    ? `Estimated, based on ${rule} (${citation}); confirm against your documents.`
    : `Estimated, based on ${rule}; confirm against your documents.`;
}

/** The earliest ISO date in a list (ISO strings sort chronologically). */
export function oldestDate(dates: (string | null | undefined)[]): string | null {
  const valid = dates.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d));
  if (valid.length === 0) return null;
  return valid.reduce((min, d) => (d < min ? d : min));
}
