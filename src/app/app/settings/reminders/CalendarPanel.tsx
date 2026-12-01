"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Copy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CALENDAR_NOTE_FIRST, CALENDAR_NOTE_SECOND, PRICE_STRING } from "./copy";

type Status = {
  available: boolean;
  enabled: boolean;
  createdAt: string | null;
  lastFetchedAt: string | null;
  consent: { version: string; text: string };
};

type Links = { webcalUrl: string; httpsUrl: string };

function when(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/**
 * Live calendar feed (report edge 12), a Transition Pass perk beside the one-time .ics
 * download on the Deadlines page. The link is shown once, right after it's created; after
 * that only "Reset link" makes a new one. Calendar alerts from the feed aren't advertised
 * until tested in Google Calendar and Outlook.
 */
export function CalendarPanel({
  passActive,
  emailRemindersOn,
  onEnabled,
  onDisabled,
}: {
  passActive: boolean;
  emailRemindersOn: boolean;
  onEnabled: () => Promise<void>;
  onDisabled: () => void;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [links, setLinks] = useState<Links | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/reminders/calendar");
      if (res.ok) setStatus((await res.json()) as Status);
    } catch {
      /* the panel shows the pass prompt or the create button either way */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/reminders/calendar", { method: "POST" });
      const data = (await res.json().catch(() => null)) as (Links & { error?: string }) | null;
      if (!res.ok || !data?.httpsUrl) {
        setError(data?.error ?? "We couldn't create the calendar link. Please try again.");
      } else {
        setLinks({ webcalUrl: data.webcalUrl, httpsUrl: data.httpsUrl });
        await load();
        await onEnabled();
      }
    } catch {
      setError("We couldn't reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/reminders/calendar", { method: "DELETE" });
      if (!res.ok) setError("We couldn't turn off the feed. Please try again.");
      setLinks(null);
      await load();
      onDisabled();
    } catch {
      setError("We couldn't reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!links) return;
    try {
      await navigator.clipboard.writeText(links.httpsUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const available = status?.available ?? passActive;

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarPlus className="size-4 text-primary" aria-hidden="true" /> Live calendar feed
        </CardTitle>
        <CardDescription>
          Subscribe once and your calendar follows your plan when a date changes. For a one-time copy, use Add to
          calendar on the <Link href="/app/deadlines" className="underline">Deadlines page</Link>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!available ? (
          <div className="space-y-3">
            <p>The live calendar feed is part of the Transition Pass.</p>
            <p className="text-muted-foreground">{PRICE_STRING}</p>
            <Button asChild variant="outline" size="sm">
              <Link href="/pricing">See the Transition Pass</Link>
            </Button>
          </div>
        ) : links ? (
          <div className="space-y-4">
            <p className="font-medium">Your calendar link is ready. We show it only once, so add it now.</p>
            <div className="flex gap-2">
              <Input readOnly value={links.httpsUrl} aria-label="Calendar link" onFocus={(e) => e.currentTarget.select()} />
              <Button variant="outline" size="icon" onClick={() => void copy()} aria-label="Copy calendar link">
                <Copy aria-hidden="true" />
              </Button>
            </div>
            {copied && <p className="text-xs text-success" role="status">Copied.</p>}
            <div className="space-y-1">
              <p className="font-medium">Apple Calendar (iPhone, iPad, Mac)</p>
              <Button asChild size="sm">
                <a href={links.webcalUrl}>Subscribe in Apple Calendar</a>
              </Button>
            </div>
            <div className="space-y-1">
              <p className="font-medium">Google Calendar (on a computer)</p>
              <ol className="list-decimal space-y-0.5 pl-5 text-muted-foreground">
                <li>Open Google Calendar in a browser on a computer; the phone app can&apos;t add a calendar by URL.</li>
                <li>Next to Other calendars, select + and then From URL.</li>
                <li>Paste the link and select Add calendar.</li>
              </ol>
            </div>
            <div className="space-y-1">
              <p className="font-medium">Outlook</p>
              <ol className="list-decimal space-y-0.5 pl-5 text-muted-foreground">
                <li>In Outlook on the web, open Calendar and select Add calendar.</li>
                <li>Choose Subscribe from web and paste the link.</li>
                <li>Name it and select Import.</li>
              </ol>
            </div>
          </div>
        ) : status?.enabled ? (
          <div className="space-y-2">
            <p>
              Your calendar link is on{status.createdAt ? ` (created ${when(status.createdAt)})` : ""}.
              {status.lastFetchedAt ? ` Your calendar last checked it ${when(status.lastFetchedAt)}.` : " No calendar has checked it yet."}
            </p>
            <p className="text-muted-foreground">
              For your privacy we show the link only once. To add it to another calendar, reset the link: the old one stops working.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-muted-foreground">{status?.consent.text ?? "Create a private calendar link for your deadlines."}</p>
            <Button size="sm" onClick={() => void create()} disabled={busy}>
              {busy ? "Creating..." : "Create calendar link"}
            </Button>
          </div>
        )}

        {available && (links || status?.enabled) && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void create()} disabled={busy}>
              Reset link
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void turnOff()} disabled={busy}>
              Turn off feed
            </Button>
          </div>
        )}

        {available && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {CALENDAR_NOTE_FIRST}
            {emailRemindersOn ? ` ${CALENDAR_NOTE_SECOND}` : ""}
          </p>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
