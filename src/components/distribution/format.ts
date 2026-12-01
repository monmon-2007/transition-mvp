/** Display helpers for calendar dates stored as ISO strings (UTC midnight, never shifted). */

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function utc(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 ? d : null;
}

/** "2027-01-15" -> "Friday, January 15, 2027". */
export function weekdayDate(iso: string): string {
  const d = utc(iso);
  return d
    ? d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })
    : iso;
}

/** "2027-01-15" -> "January 15, 2027". */
export function longDateText(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = utc(iso);
  return d ? d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : iso;
}

/** "2027-01-15" -> "Jan 15, 2027". */
export function shortDateText(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = utc(iso);
  return d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : iso;
}

/** "2026-11" -> "November 2026". */
export function monthLabel(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  return m ? `${MONTHS[+m[2] - 1]} ${m[1]}` : month;
}

/** A notice date, honest about month-only dates (New Jersey posts the month only). */
export function noticeDateText(date: string | null, precision: "day" | "month" | null): string {
  if (!date) return "Not listed";
  return precision === "month" ? `${monthLabel(date.slice(0, 7))} (month posted)` : longDateText(date);
}

export function count(n: number | null | undefined): string {
  return n == null ? "Not listed" : n.toLocaleString("en-US");
}

/** "1 notice", "3 notices". */
export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? word : pluralWord}`;
}
