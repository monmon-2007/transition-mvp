"use client";

import type { DeadlineItem } from "@/lib/deadlines";
import { AgreementInviteCard, DeadlineUnlockCard } from "@/components/pricing/UnlockCard";
import { AGREEMENT_START_HREF } from "@/lib/severance/startLink";

/** Labels that read naturally in "{label} is {date} ({n} days from today)". */
const SEVERANCE_LABELS: Record<string, string> = {
  "severance-sign": "Your severance signing deadline",
  "severance-review-period": "The end of your minimum review period",
};

/**
 * The pass prompt under the free deadline list (report edge 7, card P1). Its urgency comes
 * only from the user's own severance date. With no upcoming severance date, the public plan
 * shows a plain invitation instead, and the signed-in app shows nothing.
 */
export function AgreementPrompt({ items, publicPlan = false }: { items: DeadlineItem[]; publicPlan?: boolean }) {
  const next = items
    .filter((i) => i.id in SEVERANCE_LABELS && i.dueDate && i.daysLeft !== null && i.daysLeft >= 0)
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))[0];
  if (!next) return publicPlan ? <AgreementInviteCard href={AGREEMENT_START_HREF} /> : null;
  return (
    <DeadlineUnlockCard
      deadlineLabel={SEVERANCE_LABELS[next.id]}
      dueDate={next.dueDate!}
      daysLeft={next.daysLeft!}
      href={publicPlan ? AGREEMENT_START_HREF : undefined}
    />
  );
}
