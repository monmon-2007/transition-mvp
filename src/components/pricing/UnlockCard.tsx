"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DECLINE_LABEL } from "@/lib/pricing";
import { P1_DEADLINE_CARD, P2_PREVIEW_CARD, fill } from "@/lib/severance/copy";
import BuyPassButton from "./BuyPassButton";

/**
 * The pass's paywall cards (report edge 7). Urgency comes only from the user's own dates; there
 * is no modal, countdown or verdict, and the decline button reads "Not now".
 *
 * P1 sits directly under the free deadline list, keyed to the nearest real deadline (placed
 * there at integration). P2 sits under the agreement preview.
 */
export function DeadlineUnlockCard({
  deadlineLabel,
  dueDate,
  daysLeft,
}: {
  deadlineLabel: string;
  /** ISO date. */
  dueDate: string;
  daysLeft: number;
}) {
  const [hidden, setHidden] = useState(false);
  if (hidden || daysLeft < 0) return null;
  const date = new Date(`${dueDate}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  return (
    <aside className="rounded-xl border border-border bg-card p-5" aria-label="Understand your agreement">
      <p className="flex items-start gap-2.5 text-[15px] leading-relaxed text-foreground">
        <KeyRound className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
        {fill(P1_DEADLINE_CARD, { deadline_label: deadlineLabel, date, days_left: daysLeft })}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href="/agreement">See my agreement&apos;s free preview</Link>
        </Button>
        <Button variant="ghost" onClick={() => setHidden(true)}>{DECLINE_LABEL}</Button>
      </div>
    </aside>
  );
}

export function PreviewUnlockCard({ previewId, nDates, nClauses }: { previewId: string; nDates: number; nClauses: number }) {
  return (
    <aside className="rounded-xl border border-primary/40 bg-card p-5 shadow-card" aria-label="Unlock the full explanation">
      <p className="text-[15px] leading-relaxed text-foreground">
        {fill(P2_PREVIEW_CARD, { n_dates: nDates, n_clauses: nClauses })}
      </p>
      <BuyPassButton source="preview" previewId={previewId} className="mt-4 sm:max-w-sm" />
    </aside>
  );
}
