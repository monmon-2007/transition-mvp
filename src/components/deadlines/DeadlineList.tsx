"use client";

import { ExternalLink } from "lucide-react";
import type { DateBasis, DeadlineItem } from "@/lib/deadlines";
import { buildDeadlinesIcs } from "@/lib/deadlines/ics";
import { estimateLine, secondaryLine } from "@/lib/rules/provenance";
import { longDate } from "@/lib/rules/format";
import { UrgencyBadge, waypointTone } from "@/components/deadlines/UpcomingDeadlines";
import { WaypointDate } from "@/components/deadlines/WaypointDate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const BASIS_LABEL: Record<DateBasis, string> = {
  document: "From your documents",
  calculated: "Calculated",
  estimated: "Estimated, confirm",
  undated: "No fixed date",
};

/** Builds the .ics in the browser and downloads it; nothing is sent anywhere. */
export function downloadDeadlinesIcs(items: DeadlineItem[], filename = "novapivots-deadlines.ics"): void {
  const blob = new Blob([buildDeadlinesIcs(items)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Dated deadlines as a trail ("Coming up"), then undated ones ("Good to know"). */
export function DeadlineList({ items }: { items: DeadlineItem[] }) {
  const dated = items.filter((i) => i.dueDate);
  const undated = items.filter((i) => !i.dueDate);
  return (
    <>
      {dated.length > 0 && (
        <section aria-labelledby="dated-heading" className="space-y-3">
          <h2 id="dated-heading" className="text-sm font-medium text-muted-foreground">Coming up</h2>
          <Trail items={dated} as="ol" />
        </section>
      )}
      {undated.length > 0 && (
        <section aria-labelledby="undated-heading" className="space-y-3">
          <h2 id="undated-heading" className="text-sm font-medium text-muted-foreground">Good to know</h2>
          <Trail items={undated} as="ul" />
        </section>
      )}
    </>
  );
}

/**
 * Deadlines drawn as a trail: a dotted line runs down the left edge, and each
 * deadline hangs off it at its waypoint date.
 */
function Trail({ items, as: List }: { items: DeadlineItem[]; as: "ol" | "ul" }) {
  return (
    <List className="relative space-y-3">
      <span aria-hidden="true" className="absolute bottom-6 left-6 top-6 border-l-2 border-dotted border-input" />
      {items.map((item) => (
        <li key={item.id} className="relative flex gap-4 break-inside-avoid">
          <WaypointDate iso={item.dueDate} tone={waypointTone(item)} className="relative z-10 ring-4 ring-background" />
          <div className="min-w-0 flex-1">
            <DeadlineCard item={item} />
          </div>
        </li>
      ))}
    </List>
  );
}

export function DeadlineCard({ item }: { item: DeadlineItem }) {
  const showEstimate = (item.basis === "calculated" || item.basis === "estimated") && item.ruleLabel;
  const secondary = secondaryLine(item.source);
  return (
    <Card>
      <CardHeader>
        <div className="col-span-2 flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base">{item.title}</CardTitle>
            {item.dueDate && (
              <CardDescription className="mt-1 font-mono text-xs tabular-nums">
                {new Date(`${item.dueDate}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}
              </CardDescription>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-1.5">
            <Badge variant="outline">{BASIS_LABEL[item.basis]}</Badge>
            {item.dueDate && <UrgencyBadge item={item} />}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {showEstimate && (
          <p className="text-xs text-muted-foreground">{estimateLine(item.ruleLabel!, item.source.citation)}</p>
        )}
        {item.appliesIf && (
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Applies if:</span> {item.appliesIf}
          </p>
        )}
        {item.notice && (
          <Alert variant="warning">
            <AlertDescription>{item.notice}</AlertDescription>
          </Alert>
        )}
        <p className="text-foreground">{item.whatToDo}</p>
        {item.checklist && (
          <div className="rounded-md border border-border px-4 py-3">
            <p className="text-foreground">{item.checklist.intro}</p>
            <ol className="my-2 list-decimal space-y-1 pl-5 text-foreground">
              {item.checklist.items.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
            <p className="text-muted-foreground">{item.checklist.outro}</p>
          </div>
        )}
        {item.links && item.links.length > 0 && (
          <ul className="space-y-1">
            {item.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  {l.label} <ExternalLink className="size-3.5" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        )}
        <details className="group rounded-md bg-muted/50 px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium text-foreground">How we worked this out</summary>
          <div className="mt-2 space-y-2 text-muted-foreground">
            <p>{item.howCalculated}</p>
            {item.inputsUsed && item.inputsUsed.length > 0 && (
              <p>
                <span className="font-medium text-foreground">Worked out from:</span> {item.inputsUsed.join("; ")}.
              </p>
            )}
            <p><span className="font-medium text-foreground">Check:</span> {item.confirm}</p>
            {item.source.citation && (
              <p><span className="font-medium text-foreground">Rule:</span> <span className="font-mono text-xs">{item.source.citation}</span></p>
            )}
            {item.source.url && (
              <p>
                <a href={item.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  {item.source.label} <ExternalLink className="size-3.5" aria-hidden />
                </a>
                <span className="block text-xs">Source last checked {longDate(item.source.verifiedOn)}.</span>
              </p>
            )}
            {secondary && <p className="text-xs">{secondary}</p>}
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
