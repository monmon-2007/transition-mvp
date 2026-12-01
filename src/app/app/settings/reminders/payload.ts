import type { DeadlineItem } from "@/lib/deadlines";

/**
 * What leaves the browser when reminders or the calendar feed are on: per dated deadline,
 * only its stable rule id, its generic title and its date. No inputs, employer, amounts or
 * visa status. Health-related dates are held back unless the user has given the
 * Washington health-data consent (the backend filters them too).
 */

export type ReminderDeadline = { rule_id: string; title: string; due_date: string };

/** A deadline as the backend stores it. */
export type StoredDeadline = {
  id: number;
  ruleId: string;
  title: string;
  dueDate: string;
  version: number;
  done: boolean;
  daysLeft: number;
};

export const MAX_DEADLINES = 60;
const RULE_ID = /^[a-z0-9][a-z0-9._:-]{0,79}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEALTH_ID = /(^|[.:_-])(health|cobra|marketplace|aca|fsa|hsa|spouse-plan|medicaid|chip)([.:_-]|$)/;

/** Health coverage, COBRA, Marketplace, spouse-plan and FSA/HSA dates count as consumer health data. */
export function isHealthRelated(item: Pick<DeadlineItem, "id" | "category">): boolean {
  if (item.category === "health") return true;
  const id = item.id.toLowerCase();
  return id.startsWith("health") || id.startsWith("benefits-fsa") || HEALTH_ID.test(id);
}

function cleanTitle(title: string): string {
  return title.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

export function buildReminderPayload(
  items: DeadlineItem[],
  opts: { healthConsent: boolean },
): { deadlines: ReminderDeadline[]; heldBack: number } {
  const seen = new Set<string>();
  const deadlines: ReminderDeadline[] = [];
  let heldBack = 0;
  for (const item of items) {
    if (!item.dueDate || !ISO_DATE.test(item.dueDate)) continue;
    if (!RULE_ID.test(item.id) || seen.has(item.id)) continue;
    if (!opts.healthConsent && isHealthRelated(item)) {
      heldBack++;
      continue;
    }
    const title = cleanTitle(item.title);
    if (!title) continue;
    seen.add(item.id);
    deadlines.push({ rule_id: item.id, title, due_date: item.dueDate });
    if (deadlines.length >= MAX_DEADLINES) break;
  }
  return { deadlines, heldBack };
}

/** True when the stored set already matches what the browser would post (order doesn't matter). */
export function sameDeadlines(local: ReminderDeadline[], stored: StoredDeadline[]): boolean {
  if (local.length !== stored.length) return false;
  const byId = new Map(stored.map((s) => [s.ruleId, s]));
  return local.every((l) => {
    const s = byId.get(l.rule_id);
    return !!s && s.dueDate === l.due_date && s.title === l.title;
  });
}

/** Server-side check of a posted body: {deadlines: [...]} with valid items, or null. */
export function validateDeadlinePayload(body: unknown): ReminderDeadline[] | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const list = (body as { deadlines?: unknown }).deadlines;
  if (!Array.isArray(list) || list.length > MAX_DEADLINES) return null;
  const out: ReminderDeadline[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") return null;
    const { rule_id, title, due_date } = raw as Record<string, unknown>;
    if (typeof rule_id !== "string" || !RULE_ID.test(rule_id)) return null;
    if (typeof title !== "string") return null;
    const clean = cleanTitle(title);
    if (!clean) return null;
    if (typeof due_date !== "string" || !ISO_DATE.test(due_date)) return null;
    out.push({ rule_id, title: clean, due_date });
  }
  return out;
}
