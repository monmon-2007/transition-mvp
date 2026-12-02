"use client";

import { useEffect, useRef } from "react";
import posthog from "posthog-js";
import { CalendarClock, Sparkles } from "lucide-react";
import AiNotice from "@/components/AiNotice";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PreviewUnlockCard } from "@/components/pricing/UnlockCard";
import { AI_RESULT_BANNER, NOT_A_SUBSTITUTE, SCANNED_PAGES_NOTE } from "@/lib/severance/copy";
import { DOCUMENT_TYPE_LABELS, isUnlocked, type AgreementDeadline, type PreviewView } from "@/lib/severance/types";
import { ClauseCard, LockedClauseRow } from "./ClauseCard";

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function daysFromToday(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${iso}T00:00:00`).getTime() - today.getTime()) / 86_400_000);
}

function DeadlineRow({ d }: { d: AgreementDeadline }) {
  const days = d.date ? daysFromToday(d.date) : null;
  return (
    <li className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium text-foreground">{d.label}</p>
        {d.date && (
          <p className="text-sm text-foreground">
            {formatDate(d.date)}
            {days !== null && days >= 0 && <span className="ml-1.5 text-muted-foreground">({days} days from today)</span>}
          </p>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{d.dateOrRule}</p>
      {d.sourceQuote && d.quoteVerified ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Your agreement{d.sourcePage ? `, page ${d.sourcePage}` : ""}: &ldquo;{d.sourceQuote}&rdquo;
        </p>
      ) : (
        d.sourcePage && <p className="mt-2 text-xs text-muted-foreground">See page {d.sourcePage}; we couldn&apos;t check the exact words.</p>
      )}
    </li>
  );
}

/**
 * The preview (free) or full view of one agreement. Free: every date, the header, two clauses
 * in full and the rest as locked titles; full: every clause. The AI notice and the "not a
 * substitute" line are always shown.
 */
export default function AgreementPreviewView({ view, onUnlock }: { view: PreviewView; onUnlock?: () => void }) {
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    posthog.capture("preview_viewed", { access: view.access, dates: view.counts.dates, clauses: view.counts.clauses });
  }, [view.access, view.counts.dates, view.counts.clauses]);

  const header = view.header;
  const free = view.access === "free";
  const consideration = header?.consideration;
  const unlockRef = useRef<HTMLDivElement>(null);
  const scrollToUnlock = () => unlockRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

  return (
    <div className="space-y-8">
      <Alert variant="info" icon={<Sparkles aria-hidden />}>
        <AlertDescription className="text-sm text-foreground">{AI_RESULT_BANNER}</AlertDescription>
      </Alert>

      <section aria-labelledby="agreement-header" className="rounded-xl border border-border bg-card p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {DOCUMENT_TYPE_LABELS[header?.documentType ?? ""] ?? "Agreement"}
        </p>
        <h2 id="agreement-header" className="mt-1 text-lg font-semibold text-foreground">
          {header?.employer ?? view.fileName ?? "Your agreement"}
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          {consideration?.amount && (
            <div>
              <dt className="text-xs text-muted-foreground">What it says you receive</dt>
              <dd className="text-foreground">
                {consideration.amount}
                {consideration.schedule ? ` · ${consideration.schedule}` : ""}
              </dd>
            </div>
          )}
          {header?.governingLaw && (
            <div>
              <dt className="text-xs text-muted-foreground">Governing law</dt>
              <dd className="text-foreground">{header.governingLaw}</dd>
            </div>
          )}
          {view.pageCount && (
            <div>
              <dt className="text-xs text-muted-foreground">Pages</dt>
              <dd className="text-foreground">{view.pageCount}</dd>
            </div>
          )}
        </dl>
        {view.scannedPages.length > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            {SCANNED_PAGES_NOTE} ({view.scannedPages.length === 1 ? "page" : "pages"} {view.scannedPages.join(", ")}).
          </p>
        )}
      </section>

      <section aria-labelledby="agreement-dates" className="space-y-3">
        <h2 id="agreement-dates" className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <CalendarClock className="size-5 text-primary" aria-hidden /> Every date in your agreement
        </h2>
        {view.deadlines.length === 0 ? (
          <p className="text-sm text-muted-foreground">We didn&apos;t find dates or time limits in the text we could read. Check your agreement and any cover letter.</p>
        ) : (
          <ul className="space-y-2.5">{view.deadlines.map((d, i) => <DeadlineRow key={i} d={d} />)}</ul>
        )}
      </section>

      <section aria-labelledby="agreement-clauses" className="space-y-3">
        <h2 id="agreement-clauses" className="text-lg font-semibold text-foreground">
          {free ? `${view.counts.unlocked} of ${view.counts.clauses} clauses explained` : `All ${view.counts.clauses} clauses`}
        </h2>
        {view.clauses.map((c) =>
          isUnlocked(c) ? (
            <ClauseCard key={c.id} clause={c} scannedPages={view.scannedPages} />
          ) : (
            <LockedClauseRow key={c.id} clause={c} onUnlock={onUnlock ?? scrollToUnlock} />
          ),
        )}
      </section>

      {free && view.counts.clauses > view.counts.unlocked && (
        <div ref={unlockRef}>
          <PreviewUnlockCard previewId={view.id} nDates={view.counts.dates} nClauses={view.counts.clauses} />
        </div>
      )}

      <AiNotice>
        Written by AI from your agreement and checked against its text. It can miss or misread things, so check it
        against the original. This is general information, not legal advice. {NOT_A_SUBSTITUTE}
      </AiNotice>
    </div>
  );
}
