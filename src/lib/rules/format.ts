import { formatLongDate, parseDate } from "@/lib/deadlines/dates";

/** Whole dollars: 24000 -> "$24,000". */
export function usd(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded < 0 ? "-" : ""}$${Math.abs(rounded).toLocaleString("en-US")}`;
}

/** Dollars and cents, for per-share prices: 1.5 -> "$1.50". */
export function usdPrecise(amount: number): string {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4 });
}

/** "$1,234.50", "1234", " 1,234 " -> 1234.5. Empty or invalid -> null. */
export function parseMoney(text: string | null | undefined): number | null {
  if (text == null) return null;
  const cleaned = String(text).replace(/[$,\s]/g, "");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** "2027-01-31" or a Date -> "January 31, 2027"; null when it can't be read. */
export function longDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : parseDate(value);
  return d ? formatLongDate(d) : null;
}

/** Spells out the abbreviations DOL's tables use, for display. */
export function expandDolAbbreviations(text: string): string {
  return text
    .replace(/\bWBA\b/g, "weekly benefit amount")
    .replace(/\bAWW\b/g, "average weekly wage")
    .replace(/\bAAW\b/g, "state average annual wage")
    .replace(/\bBP\b/g, "base period")
    .replace(/\bDA\b/g, "dependents' allowance");
}
