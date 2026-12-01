"use client";

import { useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ITEMS_SOMETIMES_DISCUSSED, LOCATOR_TOPICS, explainerFor } from "@/lib/severance/clauseLibrary";
import {
  LOCATOR_BANNER, LOCATOR_DEFLECTION, LOCATOR_NO_MATCH, LOCATOR_QUESTIONS_HEADING, LOCATOR_RESULTS_HEADING,
  NOT_A_SUBSTITUTE, SCANNED_PAGES_NOTE, fill,
} from "@/lib/severance/copy";
import type { LocatorMatch, LocatorResponse } from "@/lib/severance/types";
import { ExplainerHeading } from "./ClauseCard";
import { BarLink } from "./BarReferralBox";

/** "Section 7, page 3" from whatever the match carries. */
export function citation(m: LocatorMatch): string {
  const parts = [m.section ? (/^\d/.test(m.section) ? `Section ${m.section}` : m.section) : null, m.page ? `page ${m.page}` : null];
  return parts.filter(Boolean).join(", ") || "in your agreement";
}

function MatchList({ matches }: { matches: LocatorMatch[] }) {
  return (
    <ol className="space-y-3">
      {matches.map((m, i) => (
        <li key={i} className="text-sm leading-relaxed text-foreground">
          <span className="font-medium">{i + 1}. {citation(m)}:</span>{" "}
          {m.quote ? <span>&ldquo;{m.quote}&rdquo;</span> : <span className="text-muted-foreground">({SCANNED_PAGES_NOTE})</span>}
        </li>
      ))}
    </ol>
  );
}

/**
 * Find in my agreement (report edge 26): topic chips and a short search box. Results are the
 * user's own words with section and page; legal questions get the deflection with citations
 * and the bar referral link; there is no open-ended chat.
 */
export default function Locator({ previewId, state }: { previewId: string; state: string | null }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<LocatorResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search(body: { topic?: string; query?: string }, key: string) {
    setLoading(key);
    setError(null);
    try {
      const res = await fetch(`/api/locator/${previewId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Search failed. Please try again.");
        setResult(null);
      } else {
        setResult(data as LocatorResponse);
      }
    } catch {
      setError("Search failed. Please try again.");
    }
    setLoading(null);
  }

  const explainerTypes = result ? Array.from(new Set(result.clauseTypes)) : [];

  return (
    <section aria-labelledby="locator-heading" className="space-y-5">
      <h2 id="locator-heading" className="text-lg font-semibold text-foreground">Find in my agreement</h2>
      <p className="rounded-lg border border-primary/30 bg-info-subtle p-4 text-base font-medium leading-relaxed text-foreground" role="note">
        <Sparkles className="mr-1.5 inline size-4 text-primary" aria-hidden />
        {LOCATOR_BANNER}
      </p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Topics">
        {LOCATOR_TOPICS.map((t) => (
          <Button
            key={t.key}
            variant={result?.topicKey === t.key ? "secondary" : "outline"}
            size="sm"
            onClick={() => search({ topic: t.key }, t.key)}
            disabled={loading !== null}
          >
            {loading === t.key && <Loader2 className="animate-spin" aria-hidden />}
            {t.label}
          </Button>
        ))}
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) search({ query: query.trim() }, "query");
        }}
      >
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 120))}
          placeholder="A word or phrase, like “laptop” or “bonus”"
          aria-label="Search your agreement"
          maxLength={120}
        />
        <Button type="submit" variant="outline" disabled={loading !== null || !query.trim()}>
          {loading === "query" ? <Loader2 className="animate-spin" aria-hidden /> : <Search aria-hidden />}
          Find
        </Button>
      </form>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {result && (
        <div className="space-y-4 rounded-xl border border-border bg-card p-5" aria-live="polite">
          {result.kind === "results" && (
            <>
              <h3 className="font-semibold text-foreground">
                {fill(LOCATOR_RESULTS_HEADING, { topic: result.topicLabel, n: result.matches.length })}
              </h3>
              <MatchList matches={result.matches} />
            </>
          )}

          {result.kind === "no_match" && (
            <p className="text-sm leading-relaxed text-foreground">{fill(LOCATOR_NO_MATCH, { topic: result.topicLabel })}</p>
          )}

          {result.kind === "deflection" && (
            <p className="text-sm leading-relaxed text-foreground">
              {(() => {
                const cites = result.matches.length ? result.matches.map(citation).join("; ") : "we didn't find it in the text we could read";
                const [before, after] = fill(LOCATOR_DEFLECTION, { citations: cites }).split("{link}");
                return (
                  <>
                    {before}
                    <BarLink state={state} />
                    {after}
                  </>
                );
              })()}
            </p>
          )}

          {result.kind === "negotiation" && (
            <div className="space-y-2 text-sm text-foreground">
              <p>{ITEMS_SOMETIMES_DISCUSSED.intro}</p>
              <ul className="list-disc space-y-1 pl-5">
                {ITEMS_SOMETIMES_DISCUSSED.items.map((i) => <li key={i}>{i}</li>)}
              </ul>
              <p>
                {ITEMS_SOMETIMES_DISCUSSED.outro} <BarLink state={state} />.
              </p>
              {result.matches.length > 0 && (
                <>
                  <p className="pt-2 font-medium">Where your agreement talks about it:</p>
                  <MatchList matches={result.matches} />
                </>
              )}
            </div>
          )}

          {result.scannedPages.length > 0 && result.kind !== "deflection" && (
            <p className="text-xs text-muted-foreground">
              {SCANNED_PAGES_NOTE} ({result.scannedPages.length === 1 ? "page" : "pages"} {result.scannedPages.join(", ")}).
            </p>
          )}

          {(result.kind === "results" || result.kind === "no_match") &&
            explainerTypes.map((type) => {
              const ex = explainerFor(type);
              return (
                <div key={type} className="rounded-lg bg-muted/40 p-3.5 text-sm">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground"><ExplainerHeading /></p>
                  <p className="mt-1.5 leading-relaxed text-foreground">{ex.covers}</p>
                  <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{LOCATOR_QUESTIONS_HEADING}</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-foreground">
                    {ex.questions.map((q) => <li key={q}>{q}</li>)}
                  </ul>
                </div>
              );
            })}

          <p className="text-xs text-muted-foreground">{NOT_A_SUBSTITUTE}</p>
        </div>
      )}
    </section>
  );
}
