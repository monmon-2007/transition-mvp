"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BellRing, CalendarClock, CheckCircle2, MailCheck, RefreshCw, Send } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { CONSENT_TEXT, CONSENT_VERSION, looksLikeWorkAddress } from "./copy";
import { buildReminderPayload, sameDeadlines, type ReminderDeadline, type StoredDeadline } from "./payload";
import { useLocalDeadlines } from "./useLocalDeadlines";
import { browserTimeZone, TimezoneSelect } from "./TimezoneSelect";
import { CalendarPanel } from "./CalendarPanel";

export type ReminderSettings = {
  mode: "live" | "log-only";
  liveReady: boolean;
  passActive: boolean;
  accountEmail: string | null;
  accountEmailVerified: boolean;
  emailReminders: boolean;
  reminderEmail: string | null;
  reminderEmailVerified: boolean;
  verificationSentAt: string | null;
  suppressed: string | null;
  timezone: string;
  sendHourLocal: number;
  calendarFeedEnabled: boolean;
  consentRequired: boolean;
  consent: { version: string; text: string };
  consentGrantedAt: string | null;
  testsLeftToday: number;
  deadlines: StoredDeadline[];
  verificationSent?: boolean;
  verificationError?: { code: string; message: string };
};

type Notice = { tone: "success" | "info" | "warning" | "destructive"; text: string } | null;

async function api<T>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  try {
    const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
    const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    return { ok: res.ok, status: res.status, data, error: data?.error };
  } catch {
    return { ok: false, status: 0, data: null, error: "We couldn't reach the server. Check your connection and try again." };
  }
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}

function daysText(days: number): string {
  if (days < 0) return "Passed";
  if (days === 0) return "Today";
  return days === 1 ? "1 day left" : `${days} days left`;
}

export function RemindersSettings() {
  const { items, healthConsent, ready, hasIntake } = useLocalDeadlines();
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [email, setEmail] = useState("");
  const [timezone, setTimezone] = useState("America/New_York");
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const autoSynced = useRef(false);

  const payload = useMemo(() => buildReminderPayload(items, { healthConsent }), [items, healthConsent]);

  const applySettings = useCallback((s: ReminderSettings) => {
    setSettings(s);
    setEnabled(s.emailReminders);
    setEmail(s.reminderEmail ?? "");
    setTimezone(s.timezone);
  }, []);

  const load = useCallback(async () => {
    setLoadError(null);
    const tz = browserTimeZone();
    const res = await api<ReminderSettings>(`/api/reminders/settings${tz ? `?tz=${encodeURIComponent(tz)}` : ""}`);
    if (res.ok && res.data) applySettings(res.data);
    else setLoadError(res.error ?? "We couldn't load your reminder settings.");
  }, [applySettings]);

  useEffect(() => {
    // Deferred so no state is set synchronously inside the effect.
    void Promise.resolve().then(load);
  }, [load]);

  const syncDeadlines = useCallback(
    async (deadlines: ReminderDeadline[], quiet: boolean) => {
      setSyncing(true);
      const res = await api<{ deadlines: StoredDeadline[]; created: number; changed: number; removed: number }>(
        "/api/reminders/deadlines",
        { method: "PUT", body: JSON.stringify({ deadlines }) },
      );
      setSyncing(false);
      if (res.ok && res.data) {
        setSettings((s) => (s ? { ...s, deadlines: res.data!.deadlines } : s));
        if (!quiet) setNotice({ tone: "success", text: "Your dates are up to date." });
        return true;
      }
      if (!quiet) setNotice({ tone: "destructive", text: res.error ?? "We couldn't update your dates. Please try again." });
      return false;
    },
    [],
  );

  // Re-post the dates when they've changed since they were last stored (reminders or feed on).
  useEffect(() => {
    if (!settings || !ready || !hasIntake || autoSynced.current) return;
    if (!settings.emailReminders && !settings.calendarFeedEnabled) return;
    if (sameDeadlines(payload.deadlines, settings.deadlines)) return;
    autoSynced.current = true;
    const deadlines = payload.deadlines;
    void Promise.resolve().then(() => syncDeadlines(deadlines, true));
  }, [settings, ready, hasIntake, payload.deadlines, syncDeadlines]);

  const save = async (resendConfirmation = false) => {
    if (!settings) return;
    setNotice(null);
    setFieldError(null);
    const turningOn = enabled && !settings.emailReminders;
    if (enabled && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setFieldError("Enter a valid email address.");
      return;
    }
    setSaving(true);
    const res = await api<ReminderSettings>("/api/reminders/settings", {
      method: "PUT",
      body: JSON.stringify({
        emailReminders: enabled,
        reminderEmail: email.trim(),
        timezone,
        // Ticking the box is the consent; the backend records this text's version and hash.
        consentTextVersion: enabled ? CONSENT_VERSION : undefined,
        resendConfirmation,
      }),
    });
    setSaving(false);
    if (!res.ok || !res.data) {
      setNotice({ tone: "destructive", text: res.error ?? "We couldn't save your settings. Please try again." });
      return;
    }
    applySettings(res.data);
    if (res.data.emailReminders && (turningOn || !sameDeadlines(payload.deadlines, res.data.deadlines))) {
      await syncDeadlines(payload.deadlines, true);
    }
    if (res.data.verificationError) {
      setNotice({ tone: "warning", text: res.data.verificationError.message });
    } else if (res.data.verificationSent) {
      setNotice({ tone: "info", text: `Check your inbox: we sent a confirmation link to ${res.data.reminderEmail}. Reminders start once you confirm.` });
    } else if (!res.data.emailReminders) {
      setNotice({ tone: "success", text: "Reminder emails are off." });
    } else {
      setNotice({ tone: "success", text: "Saved." });
    }
  };

  const sendTest = async () => {
    setNotice(null);
    setTesting(true);
    const res = await api<{ sent: boolean }>("/api/reminders/test", { method: "POST", body: "{}" });
    setTesting(false);
    if (res.ok) {
      setNotice({ tone: "success", text: `Test reminder sent to ${settings?.reminderEmail}.` });
      setSettings((s) => (s ? { ...s, testsLeftToday: Math.max(0, s.testsLeftToday - 1) } : s));
    } else {
      setNotice({ tone: "warning", text: res.error ?? "We couldn't send the test. Please try again." });
    }
  };

  const toggleDone = async (d: StoredDeadline) => {
    const res = await api(`/api/reminders/deadlines/${d.id}/done`, { method: "POST", body: JSON.stringify({ done: !d.done }) });
    if (res.ok) {
      setSettings((s) => (s ? { ...s, deadlines: s.deadlines.map((x) => (x.id === d.id ? { ...x, done: !d.done } : x)) } : s));
    } else {
      setNotice({ tone: "destructive", text: res.error ?? "We couldn't update that date." });
    }
  };

  if (loadError) {
    return (
      <div>
        <Header />
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <Button variant="link" onClick={() => void load()}>Try again</Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!settings) {
    return (
      <div aria-busy="true" aria-label="Loading reminder settings" className="space-y-4">
        <Header />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const consentText = settings.consent?.text || CONSENT_TEXT;
  const workWarning = email && looksLikeWorkAddress(email);
  const unchanged =
    enabled === settings.emailReminders && email.trim() === (settings.reminderEmail ?? "") && timezone === settings.timezone;
  const awaitingConfirmation = settings.emailReminders && !settings.reminderEmailVerified;

  return (
    <div>
      <Header />

      {settings.mode === "log-only" && (
        <Alert variant="info" className="mb-6">
          <AlertDescription>
            Email isn&apos;t connected on this server, so reminder emails are written to the server log instead of being sent.
          </AlertDescription>
        </Alert>
      )}
      {settings.mode === "live" && !settings.liveReady && (
        <Alert variant="warning" className="mb-6">
          <AlertDescription>Reminder emails are paused while email setup is finished. Your settings are saved.</AlertDescription>
        </Alert>
      )}

      <div role="status" aria-live="polite">
        {notice && (
          <Alert variant={notice.tone} className="mb-6">
            <AlertDescription>{notice.text}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BellRing className="size-4 text-primary" aria-hidden="true" /> Email reminders
              </CardTitle>
              <CardDescription>
                One email on reminder days, with every deadline coming up. Reminders stop once you mark a deadline done,
                and nothing is sent after a deadline.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {settings.passActive && settings.emailReminders && (
                <p className="text-sm text-muted-foreground">Included with your Transition Pass and on by default. You can turn them off any time.</p>
              )}
              <Field label={consentText} orientation="horizontal">
                <Checkbox checked={enabled} onCheckedChange={(v) => setEnabled(v === true)} />
              </Field>

              <Field
                label="Send reminders to"
                hint="Use a personal address: work mailboxes usually close after a layoff."
                error={fieldError ?? undefined}
              >
                <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              {workWarning && (
                <Alert variant="warning">
                  <AlertDescription>
                    This looks like it could be a work address. If that account is closed, reminders won&apos;t reach you.
                  </AlertDescription>
                </Alert>
              )}
              {settings.suppressed && (
                <Alert variant="destructive">
                  <AlertDescription>
                    Email to {settings.reminderEmail} bounced or was marked as spam, so we stopped sending to it. Use another address.
                  </AlertDescription>
                </Alert>
              )}
              {settings.emailReminders && settings.reminderEmailVerified && !settings.suppressed && (
                <p className="flex items-center gap-2 text-sm text-foreground">
                  <CheckCircle2 className="size-4 text-success" aria-hidden="true" /> {settings.reminderEmail} is confirmed.
                </p>
              )}
              {awaitingConfirmation && !settings.suppressed && (
                <p className="flex items-center gap-2 text-sm text-foreground">
                  <MailCheck className="size-4 text-primary" aria-hidden="true" />
                  Waiting for you to confirm {settings.reminderEmail}. Check your inbox for the link.
                  <Button variant="link" size="sm" onClick={() => void save(true)} disabled={saving}>
                    Resend the link
                  </Button>
                </p>
              )}

              <Field label="Time zone" hint={`Reminders arrive at ${settings.sendHourLocal}:00 in this time zone, only on reminder days.`}>
                <TimezoneSelect value={timezone} onChange={setTimezone} />
              </Field>
            </CardContent>
            <CardFooter className="flex flex-wrap gap-3">
              <Button onClick={() => void save()} disabled={saving || unchanged}>
                {saving ? "Saving..." : "Save reminder settings"}
              </Button>
              <Button
                variant="outline"
                onClick={() => void sendTest()}
                disabled={testing || !settings.reminderEmailVerified || settings.testsLeftToday === 0 || !!settings.suppressed}
              >
                <Send aria-hidden="true" /> {testing ? "Sending..." : "Send test reminder"}
              </Button>
              <span className="text-xs text-muted-foreground">
                {!settings.reminderEmailVerified
                  ? "Confirm your address to send a test."
                  : settings.testsLeftToday === 0
                    ? "You've used today's test reminders."
                    : `${settings.testsLeftToday} test${settings.testsLeftToday === 1 ? "" : "s"} left today.`}
              </span>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="size-4 text-primary" aria-hidden="true" /> Dates saved for reminders
              </CardTitle>
              <CardDescription>
                We store each deadline&apos;s name and date only while email reminders or the calendar feed is on, nothing
                about your employer, amounts or visa status.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {payload.heldBack > 0 && (
                <Alert variant="info">
                  <AlertDescription>
                    {payload.heldBack === 1 ? "1 health coverage date isn't" : `${payload.heldBack} health coverage dates aren't`} included
                    because you haven&apos;t agreed to us storing health information.{" "}
                    <Link href="/app/deadlines" className="font-medium underline">Change that on the Deadlines page</Link>.
                  </AlertDescription>
                </Alert>
              )}
              {settings.deadlines.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {settings.emailReminders || settings.calendarFeedEnabled
                    ? "No dated deadlines yet. Add your last day of work on the Deadlines page and they'll appear here."
                    : "Turn on email reminders or the calendar feed to save your dates here."}
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {settings.deadlines.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <div className="grid gap-0.5">
                        <span className={d.done ? "text-sm text-muted-foreground line-through" : "text-sm font-medium"}>{d.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(d.dueDate)} · {daysText(d.daysLeft)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {d.done && <Badge variant="success">Done</Badge>}
                        {d.daysLeft >= 0 && (
                          <Button size="sm" variant="ghost" onClick={() => void toggleDone(d)}>
                            {d.done ? "Undo" : "Mark done"}
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
            {(settings.emailReminders || settings.calendarFeedEnabled) && (
              <CardFooter className="flex flex-wrap items-center gap-3">
                <Button variant="outline" size="sm" onClick={() => void syncDeadlines(payload.deadlines, false)} disabled={syncing || !hasIntake}>
                  <RefreshCw aria-hidden="true" /> {syncing ? "Updating..." : "Update my dates"}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {sameDeadlines(payload.deadlines, settings.deadlines) ? "Matches your plan." : "Your plan has changed since these were saved."}
                </span>
              </CardFooter>
            )}
          </Card>
        </div>

        <CalendarPanel
          passActive={settings.passActive}
          emailRemindersOn={settings.emailReminders && settings.reminderEmailVerified}
          onEnabled={async () => {
            await load();
            await syncDeadlines(payload.deadlines, true);
          }}
          onDisabled={() => void load()}
        />
      </div>
    </div>
  );
}

function Header() {
  return (
    <PageHeader
      eyebrow="Settings"
      title="Reminders"
      description="Get an email before each deadline, or add your dates to your calendar. Dates are estimates from the info you entered; confirm them with your plan administrator or state agency."
    />
  );
}
