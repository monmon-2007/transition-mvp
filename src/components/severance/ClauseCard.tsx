import { HelpCircle, Lock, Quote } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { legalReviewCovers, LEGAL_REVIEW } from "@/lib/deadlines";
import { explainerFor } from "@/lib/severance/clauseLibrary";
import {
  LOCATOR_EXPLAINER_HEADING, LOCATOR_EXPLAINER_REVIEWED, LOCATOR_QUESTIONS_HEADING, P3_LOCKED_LINK, SCANNED_PAGES_NOTE, fill,
} from "@/lib/severance/copy";
import type { LockedClause, UnlockedClause } from "@/lib/severance/types";

const where = (section: string | null, page: number | null) =>
  [section ? (/^\d/.test(section) ? `Section ${section}` : section) : null, page ? `page ${page}` : null].filter(Boolean).join(", ");

/** "What this kind of clause generally covers (general information)" plus the reviewed line only when LEGAL_REVIEW covers explainers. */
export function ExplainerHeading() {
  const reviewed = legalReviewCovers("explainers") && LEGAL_REVIEW ? `, ${fill(LOCATOR_EXPLAINER_REVIEWED, { date: LEGAL_REVIEW.date })}` : "";
  return <>{LOCATOR_EXPLAINER_HEADING}{reviewed}:</>;
}

/** A clause the user can read: their agreement's own words, a neutral paraphrase, the static explainer and questions. */
export function ClauseCard({ clause, scannedPages }: { clause: UnlockedClause; scannedPages: number[] }) {
  const explainer = explainerFor(clause.clauseType);
  const onScannedPage = clause.page != null && scannedPages.includes(clause.page);
  return (
    <article className="rounded-xl border border-border bg-card p-5" aria-labelledby={`clause-${clause.id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`clause-${clause.id}`} className="text-base font-semibold text-foreground">{clause.title}</h3>
        <Badge variant="neutral">{clause.category}</Badge>
      </div>
      {where(clause.section, clause.page) && <p className="mt-0.5 text-xs text-muted-foreground">{where(clause.section, clause.page)}</p>}

      {clause.quote && clause.quoteVerified ? (
        <blockquote className="mt-3 flex gap-2 border-l-2 border-primary/50 pl-3 text-[15px] leading-relaxed text-foreground">
          <Quote className="mt-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span>&ldquo;{clause.quote}&rdquo;</span>
        </blockquote>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          {onScannedPage ? `${SCANNED_PAGES_NOTE}.` : "We couldn't match this section to the exact words in your file."}
          {clause.page ? ` See page ${clause.page} of your agreement.` : ""}
        </p>
      )}
      {clause.paraphrase && <p className="mt-3 text-sm leading-relaxed text-foreground">{clause.paraphrase}</p>}

      <div className="mt-4 rounded-lg bg-muted/40 p-3.5 text-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground"><ExplainerHeading /></p>
        <p className="mt-1.5 leading-relaxed text-foreground">{explainer.covers}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <HelpCircle className="size-3.5" aria-hidden /> {LOCATOR_QUESTIONS_HEADING}
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-foreground">
          {explainer.questions.map((q) => <li key={q}>{q}</li>)}
        </ul>
      </div>
    </article>
  );
}

/** A locked clause: title, category and page only, with placeholder lines labeled "Locked" (never blurred text). */
export function LockedClauseRow({ clause, onUnlock }: { clause: LockedClause; onUnlock?: () => void }) {
  return (
    <article className="rounded-xl border border-border bg-card p-5" aria-labelledby={`clause-${clause.id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`clause-${clause.id}`} className="text-base font-semibold text-foreground">{clause.title}</h3>
        <Badge variant="neutral">{clause.category}</Badge>
      </div>
      {clause.page && <p className="mt-0.5 text-xs text-muted-foreground">page {clause.page}</p>}
      <div className="mt-3 space-y-2" aria-hidden>
        <div className="h-2.5 w-11/12 rounded bg-muted" />
        <div className="h-2.5 w-4/5 rounded bg-muted" />
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><Lock className="size-3" aria-hidden /> Locked</span>
        {onUnlock ? (
          <button type="button" onClick={onUnlock} className="font-medium text-primary underline-offset-4 hover:underline">
            {P3_LOCKED_LINK}
          </button>
        ) : (
          <Link href="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">{P3_LOCKED_LINK}</Link>
        )}
      </p>
    </article>
  );
}
