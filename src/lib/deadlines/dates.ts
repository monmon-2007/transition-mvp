/**
 * Calendar-date helpers. Dates are handled as UTC midnight so adding days never shifts
 * across a daylight-saving change or the user's time zone.
 */

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

function utc(y: number, m: number, d: number): Date | null {
  const date = new Date(Date.UTC(y, m, d));
  // Reject impossible dates such as 2026-02-31 instead of silently rolling over.
  return date.getUTCFullYear() === y && date.getUTCMonth() === m && date.getUTCDate() === d ? date : null;
}

/**
 * Parses the date formats that appear in intake answers and AI-extracted fields:
 * 2026-03-05, 2026-03-05T..., 03/05/2026, 3/5/26, "March 5, 2026", "5 March 2026".
 * Returns null for anything else (e.g. "30 days after signing").
 */
export function parseDate(text: string | null | undefined): Date | null {
  if (!text) return null;
  const s = text.trim();

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
  if (m) return utc(+m[1], +m[2] - 1, +m[3]);

  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return utc(year, +m[1] - 1, +m[2]); // US order: month/day/year
  }

  m = s.match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/);
  if (m) {
    const month = MONTHS.findIndex((name) => name.startsWith(m![1].toLowerCase()) && m![1].length >= 3);
    if (month !== -1) return utc(+m[3], month, +m[2]);
  }

  m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?,?\s+(\d{4})$/);
  if (m) {
    const month = MONTHS.findIndex((name) => name.startsWith(m![2].toLowerCase()) && m![2].length >= 3);
    if (month !== -1) return utc(+m[3], month, +m[1]);
  }

  return null;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

/** The given instant as a UTC-midnight calendar date in the user's local calendar. */
export function calendarDate(now: Date): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The later of two dates, ignoring nulls. */
export function later(a: Date | null, b: Date | null): Date | null {
  if (!a) return b;
  if (!b) return a;
  return a.getTime() >= b.getTime() ? a : b;
}

/** The earlier of two dates, ignoring nulls. */
export function earlier(a: Date | null, b: Date | null): Date | null {
  if (!a) return b;
  if (!b) return a;
  return a.getTime() <= b.getTime() ? a : b;
}

/**
 * Calendar months later, clamped to the last day of the target month
 * (31 Jan + 3 months = 30 Apr; 30 Nov + 3 months = 28 or 29 Feb). Never shifts weekends.
 */
export function addMonthsClamped(date: Date, months: number): Date {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + months;
  const targetYear = y + Math.floor(m / 12);
  const targetMonth = ((m % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, targetMonth, Math.min(date.getUTCDate(), lastDay)));
}

/** Years later, clamped the same way (29 Feb 2028 + 1 year = 28 Feb 2029). */
export function addYearsClamped(date: Date, years: number): Date {
  return addMonthsClamped(date, years * 12);
}

function isWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

/**
 * N working days after `date`, counting Monday to Friday only. Holidays aren't modeled,
 * so the result is never later than the true date (holidays can only add time).
 */
export function addWorkingDays(date: Date, n: number): Date {
  let d = date;
  let added = 0;
  while (added < n) {
    d = addDays(d, 1);
    if (!isWeekend(d)) added++;
  }
  return d;
}

/** The first Monday-to-Friday day after `date` (holidays not modeled). */
export function nextBusinessDay(date: Date): Date {
  return addWorkingDays(date, 1);
}

/** "January 31, 2027" for a UTC-midnight date. */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
