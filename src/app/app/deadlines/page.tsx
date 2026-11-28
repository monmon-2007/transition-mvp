"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { CalendarClock, CalendarPlus, ExternalLink, ListChecks } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/DashboardContext";
import { computeDeadlines, LEGAL_REVIEW, RULES_LAST_CHECKED, type DateBasis, type DeadlineItem } from "@/lib/deadlines";
import { deadlineInputFromIntake } from "@/lib/deadlines/fromIntake";
import { patchIntakeFields } from "@/lib/api/layoffIntake";
import { Switch } from "@/components/ui/switch";
import { buildDeadlinesIcs } from "@/lib/deadlines/ics";
import { userScopedKey } from "@/lib/userStorage";
import { UrgencyBadge, waypointTone } from "@/components/deadlines/UpcomingDeadlines";
import { WaypointDate } from "@/components/deadlines/WaypointDate";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupOption } from "@/components/ui/radio-group";
import { EmptyState } from "@/components/ui/empty-state";

type Answer = "yes" | "no" | "unsure";
type Situation = { age40Plus: Answer; groupLayoff: Answer };
const DEFAULT_SITUATION: Situation = { age40Plus: "unsure", groupLayoff: "unsure" };
const STORAGE_BASE = "career-transition:deadline-situation";

const BASIS_LABEL: Record<DateBasis, string> = {
  document: "From your documents",
  calculated: "Calculated",
  estimated: "Estimated, confirm",
  undated: "No fixed date",
};

const toBool = (a: Answer) => (a === "yes" ? true : a === "no" ? false : null);

export default function DeadlinesPage() {
  const { intake, refreshIntake } = useDashboard();
  const [consentSaving, setConsentSaving] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const healthConsent = intake?.healthDataConsent === "yes";

  const setHealthConsent = async (on: boolean) => {
    setConsentSaving(true);
    setConsentError(null);
    try {
      // Withdrawing ("") makes the backend delete stored health coverage details.
      await patchIntakeFields({ healthDataConsent: on ? "yes" : "" });
      await refreshIntake();
    } catch {
      setConsentError("Couldn't save that. Please try again.");
    } finally {
      setConsentSaving(false);
    }
  };
  const { data: session } = useSession();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const storageKey = userScopedKey(STORAGE_BASE, userId);

  // Two answers the intake doesn't ask yet. Kept on this device until they move into the intake.
  const [situation, setSituation] = useState<Situation>(DEFAULT_SITUATION);
  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setSituation({ ...DEFAULT_SITUATION, ...JSON.parse(saved) });
    } catch {
      /* ignore bad or unavailable storage */
    }
  }, [storageKey]);

  const update = (patch: Partial<Situation>) => {
    const next = { ...situation, ...patch };
    setSituation(next);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
    }
  };

  const items = useMemo(
    () =>
      computeDeadlines(
        deadlineInputFromIntake(intake, {
          age40Plus: toBool(situation.age40Plus),
          groupLayoff: toBool(situation.groupLayoff),
        }),
      ),
    [intake, situation],
  );
  const dated = items.filter((i) => i.dueDate);

  const downloadCalendar = () => {
    const blob = new Blob([buildDeadlinesIcs(items)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "novapivots-deadlines.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  const undated = items.filter((i) => !i.dueDate);
  const hasSeparationDate = !!(intake?.terminationDate || intake?.lastWorkingDay);

  return (
    <div>
      <PageHeader
        eyebrow="Deadlines"
        title="Your dates, in order"
        description="Every date here is worked out from fixed rules, and says where the rule comes from. Check each one against your own paperwork."
        actions={
          <>
          {dated.length > 0 && (
            <Button onClick={downloadCalendar}>
              <CalendarPlus aria-hidden /> Add to calendar
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/app/plan">
              <ListChecks aria-hidden /> Action plan
            </Link>
          </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          {!hasSeparationDate && (
            <Alert variant="warning">
              <AlertDescription>
                Add your last day of work to see dated deadlines.{" "}
                <Link href="/onboarding/layoff?edit=true" className="font-medium underline">
                  Update your details
                </Link>
              </AlertDescription>
            </Alert>
          )}

          {items.length === 0 ? (
            <EmptyState
              icon={<CalendarClock />}
              title="No deadlines yet"
              description="Tell us about your layoff, or upload your severance agreement, and your deadlines will appear here."
              action={
                <Button asChild>
                  <Link href="/onboarding/layoff?edit=true">Add your details</Link>
                </Button>
              }
            />
          ) : (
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
          )}

          <p className="text-xs leading-relaxed text-muted-foreground">
            This is general information, not legal advice. Deadlines can differ by plan, state and agreement;
            when your documents give a different date, go by your documents. Rules last checked{" "}
            {new Date(`${RULES_LAST_CHECKED}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}
            {LEGAL_REVIEW ? `, reviewed by an employment lawyer on ${LEGAL_REVIEW}` : ""}.
          </p>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Make these dates exact</CardTitle>
              <CardDescription>Two answers change your severance timeline.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium text-foreground">Are you 40 or older?</legend>
                <RadioGroup value={situation.age40Plus} onValueChange={(v) => update({ age40Plus: v as Answer })}>
                  <RadioGroupOption value="yes" label="Yes" />
                  <RadioGroupOption value="no" label="No" />
                  <RadioGroupOption value="unsure" label="Prefer not to say" />
                </RadioGroup>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium text-foreground">Were others laid off at the same time?</legend>
                <RadioGroup value={situation.groupLayoff} onValueChange={(v) => update({ groupLayoff: v as Answer })}>
                  <RadioGroupOption value="yes" label="Yes, a group layoff" />
                  <RadioGroupOption value="no" label="No, just me" />
                  <RadioGroupOption value="unsure" label="Not sure" />
                </RadioGroup>
              </fieldset>
              <p className="text-xs text-muted-foreground">Saved on this device only.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Health coverage details</CardTitle>
              <CardDescription>
                Lets us date your COBRA, Marketplace and FSA deadlines.{" "}
                <Link href="/privacy/health-data" className="underline">How we handle it</Link>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <label className="flex items-center justify-between gap-3 text-sm text-foreground">
                <span>{healthConsent ? "Stored with your consent" : "Not stored"}</span>
                <Switch
                  checked={healthConsent}
                  disabled={consentSaving}
                  onCheckedChange={setHealthConsent}
                  aria-label="Allow NovaPivots to store health coverage details"
                />
              </label>
              {healthConsent && (
                <p className="text-xs text-muted-foreground">Turning this off deletes the health details we hold.</p>
              )}
              {consentError && <p className="text-xs text-destructive">{consentError}</p>}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

/**
 * Deadlines drawn as a trail: a dotted line runs down the left edge, and each
 * deadline hangs off it at its waypoint date.
 */
function Trail({ items, as: List }: { items: DeadlineItem[]; as: "ol" | "ul" }) {
  return (
    <List className="relative space-y-3">
      <span
        aria-hidden="true"
        className="absolute bottom-6 left-6 top-6 border-l-2 border-dotted border-input"
      />
      {items.map((item) => (
        <li key={item.id} className="relative flex gap-4">
          <WaypointDate iso={item.dueDate} tone={waypointTone(item)} className="relative z-10 ring-4 ring-background" />
          <div className="min-w-0 flex-1">
            <DeadlineCard item={item} />
          </div>
        </li>
      ))}
    </List>
  );
}

function DeadlineCard({ item }: { item: DeadlineItem }) {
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
        <details className="group rounded-md bg-muted/50 px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium text-foreground">How we worked this out</summary>
          <div className="mt-2 space-y-2 text-muted-foreground">
            <p>{item.howCalculated}</p>
            <p><span className="font-medium text-foreground">Check:</span> {item.confirm}</p>
            {item.source.citation && (
              <p><span className="font-medium text-foreground">Rule:</span> <span className="font-mono text-xs">{item.source.citation}</span></p>
            )}
            {item.source.url && (
              <a
                href={item.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {item.source.label} <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
