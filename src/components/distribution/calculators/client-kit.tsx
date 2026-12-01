"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CalendarPlus, Check, Link2 } from "lucide-react";
import type { DeadlineItem } from "@/lib/deadlines";
import { DeadlineCard, downloadDeadlinesIcs } from "@/components/deadlines/DeadlineList";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { readDateFragment, shareableLink } from "./fragment";

const noSubscription = () => () => {};
let todayCache: Date | null = null;
function todaySnapshot(): Date {
  const now = new Date();
  // Same object all day, so React sees a stable value; a new one after midnight.
  if (!todayCache || todayCache.toDateString() !== now.toDateString()) todayCache = now;
  return todayCache;
}

/**
 * Today in the browser, or null during the server render. Dates that depend on "today"
 * (days left, urgency) are only ever computed in the browser, so static pages never show
 * a build-day date or mismatch on hydration.
 */
export function useBrowserToday(): Date | null {
  return useSyncExternalStore(noSubscription, todaySnapshot, () => null);
}

/** Whether the browser offers the native share sheet (false during the server render). */
export function useCanNativeShare(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
}

/**
 * Reads dates from the URL fragment once on load (shared links), then removes the fragment
 * from the address bar so the dates don't linger in history or in any page-view URL.
 */
export function useFragmentDates(keys: readonly string[], apply: (values: Record<string, string>) => void): void {
  useEffect(() => {
    const read = () => {
      const values = readDateFragment(window.location.hash, keys);
      if (Object.keys(values).length === 0) return;
      apply(values);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    };
    read();
    // A shared link pasted into a tab already on this page changes only the fragment.
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
    // Subscribes once on mount by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function DateInput({
  label,
  hint,
  value,
  onChange,
  required,
}: {
  label: string;
  hint?: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <Field label={label} hint={hint} required={required}>
      <Input type="date" value={value} onChange={(e) => onChange(e.target.value)} className="font-mono tabular-nums" />
    </Field>
  );
}

/** Dated results with weekday, sources and "Add to calendar" for each date or all of them. */
export function ResultList({ items, filePrefix }: { items: DeadlineItem[]; filePrefix: string }) {
  const dated = items.filter((i) => i.dueDate);
  return (
    <div className="space-y-4">
      <ol className="space-y-4">
        {items.map((item) => (
          <li key={item.id} className="space-y-2">
            <DeadlineCard item={item} />
            {item.dueDate && (
              <Button variant="outline" size="sm" onClick={() => downloadDeadlinesIcs([item], `${filePrefix}-${item.id}.ics`)}>
                <CalendarPlus aria-hidden /> Add to calendar
              </Button>
            )}
          </li>
        ))}
      </ol>
      {dated.length > 1 && (
        <Button onClick={() => downloadDeadlinesIcs(dated, `${filePrefix}.ics`)}>
          <CalendarPlus aria-hidden /> Add all {dated.length} dates to my calendar
        </Button>
      )}
    </div>
  );
}

/** Copies a link whose dates sit after the "#", which browsers never send to a server. */
export function CopyDatesLink({ path, values, keys }: { path: string; values: Record<string, string>; keys: readonly string[] }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [link, setLink] = useState("");

  async function copy() {
    const url = shareableLink(window.location.origin, path, values, keys);
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("manual");
    }
  }

  return (
    <div className="space-y-2">
      <Button variant="ghost" size="sm" onClick={copy}>
        {state === "copied" ? <Check aria-hidden /> : <Link2 aria-hidden />}
        {state === "copied" ? "Link copied" : "Copy a link with these dates"}
      </Button>
      {state === "manual" && (
        <Input readOnly value={link} aria-label="Link with these dates" onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
      )}
      <p className="text-xs text-muted-foreground">The dates go after the # in the link, a part browsers don&apos;t send to our server.</p>
    </div>
  );
}
