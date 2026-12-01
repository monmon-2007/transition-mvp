import type { DeadlineItem, Urgency } from "@/lib/deadlines";
import { calendarDate, daysBetween, parseDate, toISODate } from "@/lib/deadlines/dates";

/** Same thresholds as the engine, so calculator and plan badges agree. */
export function urgencyFor(daysLeft: number | null): Urgency {
  if (daysLeft === null) return "undated";
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= 3) return "urgent";
  if (daysLeft <= 14) return "soon";
  return "later";
}

/**
 * Re-dates an engine item and applies a patch, keeping every other field (including any
 * the engine adds later), so calculator items stay valid DeadlineItems.
 */
export function redate(item: DeadlineItem, due: Date | null, today: Date, patch: Partial<DeadlineItem> = {}): DeadlineItem {
  const daysLeft = due ? daysBetween(calendarDate(today), due) : null;
  return { ...item, ...patch, dueDate: due ? toISODate(due) : null, daysLeft, urgency: urgencyFor(daysLeft) };
}

/** Dated items soonest first, then undated (the engine's order). */
export function sortItems(items: DeadlineItem[]): DeadlineItem[] {
  return [...items].sort((a, b) => {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return 0;
  });
}

/** Strict YYYY-MM-DD (what <input type="date"> produces) to a UTC date, else null. */
export function isoToDate(value: string | null | undefined): Date | null {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseDate(value) : null;
}
