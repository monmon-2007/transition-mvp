"use client";

import Link from "next/link";
import { CalendarClock, ChevronRight } from "lucide-react";
import type { DeadlineItem, Urgency } from "@/lib/deadlines";
import { Badge } from "@/components/ui/badge";
import { WaypointDate } from "./WaypointDate";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SIGNAL_BADGE = "bg-signal-subtle text-signal-text";
const URGENCY_BADGE: Record<Urgency, { label: (d: number | null) => string; variant: "destructive" | "neutral" | "outline"; className?: string }> = {
  overdue: { label: () => "Date passed", variant: "destructive" },
  urgent: { label: (d) => (d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`), variant: "neutral", className: SIGNAL_BADGE },
  soon: { label: (d) => `In ${d} days`, variant: "neutral", className: SIGNAL_BADGE },
  later: { label: (d) => `In ${d} days`, variant: "neutral" },
  undated: { label: () => "No date", variant: "outline" },
};

/** Trail-marker orange for anything due within two weeks (or passed). */
export function waypointTone(item: DeadlineItem): "default" | "signal" | "muted" {
  if (!item.dueDate) return "muted";
  return item.urgency === "later" ? "default" : "signal";
}

export function formatDue(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function UrgencyBadge({ item }: { item: DeadlineItem }) {
  const style = URGENCY_BADGE[item.urgency];
  return <Badge variant={style.variant} className={style.className}>{style.label(item.daysLeft)}</Badge>;
}

/** Compact list of the next few dated deadlines, for the dashboard. */
export default function UpcomingDeadlines({
  items,
  limit = 3,
  href = "/app/deadlines",
}: {
  items: DeadlineItem[];
  limit?: number;
  href?: string;
}) {
  const dated = items.filter((i) => i.dueDate).slice(0, limit);
  if (dated.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClock className="size-4 text-primary" aria-hidden /> Coming up
        </CardTitle>
        <CardAction>
          <Link href={href} className="inline-flex items-center gap-0.5 text-sm font-medium text-primary hover:underline">
            All deadlines <ChevronRight className="size-4" aria-hidden />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {dated.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <WaypointDate iso={item.dueDate} tone={waypointTone(item)} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDue(item.dueDate!)}
                  {item.basis === "estimated" && " · estimated, confirm with your documents"}
                </p>
              </div>
              <UrgencyBadge item={item} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
