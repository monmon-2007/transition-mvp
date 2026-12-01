"use client";

import type { DeadlineItem } from "@/lib/deadlines";
import { DeadlineUnlockCard } from "@/components/pricing/UnlockCard";

/** Labels that read naturally in "{label} is {date} ({n} days from today)". */
const SEVERANCE_LABELS: Record<string, string> = {
  "severance-sign": "Your severance signing deadline",
  "severance-review-period": "The end of your minimum review period",
};

/**
 * The pass prompt under the free deadline list (report edge 7, card P1). Its urgency comes
 * only from the user's own severance date; with no upcoming severance date, it shows nothing.
 */
export function AgreementPrompt({ items }: { items: DeadlineItem[] }) {
  const next = items
    .filter((i) => i.id in SEVERANCE_LABELS && i.dueDate && i.daysLeft !== null && i.daysLeft >= 0)
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))[0];
  if (!next) return null;
  return <DeadlineUnlockCard deadlineLabel={SEVERANCE_LABELS[next.id]} dueDate={next.dueDate!} daysLeft={next.daysLeft!} />;
}
