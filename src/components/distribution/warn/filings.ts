/** Wording for the filings folded into one notice. */

import type { WarnFiling } from "./types";

const RELATION_LABEL: Record<NonNullable<WarnFiling["relation"]>, string> = {
  original: "Original notice",
  "additional-site": "Another site",
  "additional-round": "Additional layoffs",
  amendment: "Amendment",
};

/** Data written before `relation` existed doesn't say how later filings relate, so they get a neutral label. */
export function filingLabel(f: Pick<WarnFiling, "relation">, index: number): string {
  if (f.relation) return RELATION_LABEL[f.relation];
  return index === 0 ? "Original notice" : `Filing ${index + 1}`;
}

/** Why the headline effective date differs from the first filing's. */
export function effectiveDateNote(filings: Pick<WarnFiling, "relation">[], firstDate: string): string {
  const amendedOnly = filings.length > 1 && filings.slice(1).every((f) => f.relation === "amendment");
  return amendedOnly ? `from the latest filing; first filed as ${firstDate}` : `from the latest filing; the first filing says ${firstDate}`;
}

/** States file "Alameda County" (CA, IL) or "Kings" (NY, TX). */
export function countyLabel(county: string): string {
  return /\bcount(?:y|ies)$/i.test(county.trim()) ? county.trim() : `${county.trim()} County`;
}
