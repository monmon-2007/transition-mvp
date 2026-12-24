import type { BriefData } from "./types";

/** The employer on the brief's cover: what the user entered, else the name read from their newest agreement. */
export function briefEmployer(brief: Pick<BriefData, "cover" | "agreements">): string | null {
  const entered = brief.cover.employer?.trim();
  if (entered) return entered;
  const read = brief.agreements[0]?.header?.employer?.trim();
  return read ? `${read} (from the agreement)` : null;
}
