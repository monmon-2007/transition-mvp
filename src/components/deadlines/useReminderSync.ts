"use client";

import { useEffect, useRef } from "react";
import type { DeadlineItem } from "@/lib/deadlines";
import { buildReminderPayload, sameDeadlines } from "@/app/app/settings/reminders/payload";

type StoredDeadline = Parameters<typeof sameDeadlines>[1][number];
type ReminderStatus = { emailReminders: boolean; calendarFeedEnabled: boolean; deadlines: StoredDeadline[] };

/**
 * Keeps reminder emails and the calendar feed in step with the Deadlines page: when either
 * is on and the user's dates change, re-posts the set ({rule_id, title, due_date} only;
 * health dates only with health-data consent). Does nothing for users without reminders.
 */
export function useReminderSync(items: DeadlineItem[], opts: { enabled: boolean; healthConsent: boolean }) {
  const status = useRef<ReminderStatus | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    if (!opts.enabled || loaded.current) return;
    loaded.current = true;
    fetch("/api/reminders/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ReminderStatus | null) => {
        if (data && typeof data.emailReminders === "boolean") status.current = data;
      })
      .catch(() => {
        /* reminders unavailable: nothing to keep in step */
      });
  }, [opts.enabled]);

  useEffect(() => {
    if (!opts.enabled) return;
    const timer = setTimeout(() => {
      const s = status.current;
      if (!s || (!s.emailReminders && !s.calendarFeedEnabled)) return;
      const { deadlines } = buildReminderPayload(items, { healthConsent: opts.healthConsent });
      if (sameDeadlines(deadlines, s.deadlines ?? [])) return;
      fetch("/api/reminders/deadlines", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deadlines }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { deadlines?: StoredDeadline[] } | null) => {
          if (data?.deadlines && status.current) status.current = { ...status.current, deadlines: data.deadlines };
        })
        .catch(() => {
          /* the settings page re-posts on its next visit */
        });
    }, 2000);
    return () => clearTimeout(timer);
  }, [items, opts.enabled, opts.healthConsent]);
}
