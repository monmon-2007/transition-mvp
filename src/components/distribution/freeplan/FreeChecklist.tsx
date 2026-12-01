"use client";

import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { computeDeadlines } from "@/lib/deadlines";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { Button } from "@/components/ui/button";
import { DateInput, useBrowserToday } from "../calculators/client-kit";
import { weekdayDate } from "../format";
import type { ChecklistItem } from "./checklist";

/**
 * The printable checklist. Dates are optional and computed only in this browser; without
 * them each item prints with a blank line to write the date on.
 */
export function FreeChecklist({ items, state }: { items: ChecklistItem[]; state: string | null }) {
  const today = useBrowserToday();
  const [lastDay, setLastDay] = useState("");
  const [coverageEnd, setCoverageEnd] = useState("");

  const dates = useMemo(() => {
    const out = new Map<string, string>();
    if (!today || (!lastDay && !coverageEnd)) return out;
    const engine = computeDeadlines(
      { terminationDate: lastDay || null, healthCoverageEnds: coverageEnd || null, workState: state, visaType: lastDay ? "H-1B" : null },
      today,
    );
    for (const i of engine) if (i.dueDate) out.set(i.id, i.dueDate);
    return out;
  }, [today, lastDay, coverageEnd, state]);

  return (
    <div className="ph-no-capture space-y-6">
      <div className="grid gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end print:hidden">
        <DateInput label="Your last day of work" value={lastDay} onChange={setLastDay} hint="Optional. Fills in the dates below." />
        <DateInput label="Last day of your health coverage" value={coverageEnd} onChange={setCoverageEnd} hint="Optional. Often the end of the month you leave." />
        <Button variant="outline" onClick={() => window.print()}>
          <Printer aria-hidden /> Print / Save as PDF
        </Button>
      </div>

      <ol className="space-y-4">
        {items.map((item, index) => {
          const due = item.engineIds.map((id) => dates.get(id)).find(Boolean);
          return (
            <li key={item.key} className="break-inside-avoid space-y-2 rounded-lg border border-border bg-card p-4">
              <div className="flex items-start gap-3">
                <span aria-hidden className="mt-0.5 inline-block size-5 shrink-0 rounded border-2 border-input" />
                <div className="min-w-0 space-y-2">
                  <h2 className="font-semibold text-foreground">
                    {index + 1}. {item.title}
                  </h2>
                  <p className="text-[15px] leading-relaxed text-foreground">{item.rule}</p>
                  {item.notes.map((n) => (
                    <p key={n} className="text-sm text-muted-foreground">
                      {n}
                    </p>
                  ))}
                  {item.engineIds.length > 0 && (
                    <p className="text-sm">
                      <span className="font-medium text-foreground">Your date: </span>
                      {due ? (
                        <span className="font-mono tabular-nums">{weekdayDate(due)} (estimated; confirm against your documents)</span>
                      ) : (
                        <span className="inline-block w-48 border-b border-dotted border-input align-bottom" aria-label="blank" />
                      )}
                    </p>
                  )}
                  {item.links.length > 0 && (
                    <ul className="space-y-1 text-sm">
                      {item.links.map((l) => (
                        <li key={`${l.url}-${l.label}`} className="print-url">
                          <ExternalTextLink href={l.url}>{l.label}</ExternalTextLink>
                          {l.note && <span className="text-muted-foreground"> {l.note}</span>}
                          <span className="hidden font-mono text-xs text-muted-foreground print:inline"> {l.url}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
