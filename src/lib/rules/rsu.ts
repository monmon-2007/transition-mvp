/**
 * RSU vests around the separation date (edge 25). Share counts by default; a dollar
 * figure only at a price the user entered. States no entitlement either way.
 */

import { daysBetween, parseDate } from "@/lib/deadlines/dates";

export type Vest = { date: string; shares: number };

export type VestMap = {
  last: { date: Date; shares: number } | null;
  next: { date: Date; shares: number; daysAfter: number } | null;
  /** Total shares scheduled to vest after the separation date. */
  totalAfter: number;
  /** totalAfter × price, only when the user entered a price. */
  valueAfter: number | null;
};

export function mapVests(vests: Vest[], separation: Date, price?: number | null): VestMap {
  const dated = vests
    .map((v) => ({ date: parseDate(v.date), shares: Number(v.shares) }))
    .filter((v): v is { date: Date; shares: number } => v.date !== null && Number.isFinite(v.shares) && v.shares > 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const onOrBefore = dated.filter((v) => v.date.getTime() <= separation.getTime());
  const after = dated.filter((v) => v.date.getTime() > separation.getTime());
  const totalAfter = after.reduce((sum, v) => sum + v.shares, 0);

  return {
    last: onOrBefore.length ? onOrBefore[onOrBefore.length - 1] : null,
    next: after.length ? { ...after[0], daysAfter: daysBetween(separation, after[0].date) } : null,
    totalAfter,
    valueAfter: typeof price === "number" && price > 0 ? totalAfter * price : null,
  };
}

/** Parses pasted portal text: one vest per line, "2027-03-15, 250" or "3/15/2027 250 shares". */
export function parseVestSchedule(text: string): Vest[] {
  const vests: Vest[] = [];
  for (const line of text.split(/\r?\n/)) {
    const dateMatch = line.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|[A-Za-z]{3,9}\.? \d{1,2},? \d{4})/);
    if (!dateMatch) continue;
    const rest = line.replace(dateMatch[0], " ");
    const shareMatch = rest.match(/(\d[\d,]*(?:\.\d+)?)/);
    const date = parseDate(dateMatch[0]);
    if (!date || !shareMatch) continue;
    const shares = Number(shareMatch[1].replace(/,/g, ""));
    if (shares > 0) vests.push({ date: date.toISOString().slice(0, 10), shares });
  }
  return vests;
}
