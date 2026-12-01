"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { CalendarClock, CalendarPlus, ListChecks, Printer } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/DashboardContext";
import { computeDeadlines, legalReviewCovers, LEGAL_REVIEW, RULES_LAST_CHECKED } from "@/lib/deadlines";
import { parseDate } from "@/lib/deadlines/dates";
import { deadlineInputFromIntake } from "@/lib/deadlines/fromIntake";
import { patchIntakeFields } from "@/lib/api/layoffIntake";
import { deadlineInputFromPlan, planInputsKey, usePlanInputs, type PlanInputs } from "@/lib/planInputs";
import { longDate } from "@/lib/rules/format";
import { userScopedKey } from "@/lib/userStorage";
import { parseUsState } from "@/lib/usStates";
import { AgreementPrompt } from "@/components/deadlines/AgreementPrompt";
import { useReminderSync } from "@/components/deadlines/useReminderSync";
import { DeadlineList, downloadDeadlinesIcs } from "@/components/deadlines/DeadlineList";
import { SituationCards } from "@/components/rules/RuleCards";
import { SituationForm } from "@/components/rules/SituationForm";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";

/** Where the two situation answers lived before they moved into the plan inputs. */
const LEGACY_SITUATION_BASE = "career-transition:deadline-situation";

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
  // Extra answers (situation, 401(k) loan, grants, ...) stay in this browser, scoped to the user.
  const { inputs: plan, update, loaded } = usePlanInputs(userId ? planInputsKey(userId) : null);

  // One-time move of the old "40+ / group layoff" answers into the plan inputs.
  useEffect(() => {
    const legacyKey = userScopedKey(LEGACY_SITUATION_BASE, userId);
    if (!loaded || !legacyKey) return;
    try {
      const saved = localStorage.getItem(legacyKey);
      if (!saved) return;
      const old = JSON.parse(saved) as { age40Plus?: string; groupLayoff?: string };
      const toBool = (a?: string) => (a === "yes" ? true : a === "no" ? false : null);
      const patch: Partial<PlanInputs> = {};
      if (plan.age40Plus === undefined) patch.age40Plus = toBool(old.age40Plus);
      if (plan.groupLayoff === undefined) patch.groupLayoff = toBool(old.groupLayoff);
      update(patch);
      localStorage.removeItem(legacyKey);
    } catch {
      /* ignore bad or unavailable storage */
    }
  }, [loaded, userId, plan.age40Plus, plan.groupLayoff, update]);

  const baseInput = useMemo(() => {
    const base = deadlineInputFromIntake(intake);
    // Fall back to the intake's location for state rules until the user picks a state.
    return { ...base, workState: parseUsState(intake?.location) ?? parseUsState(intake?.governingLaw) ?? null };
  }, [intake]);
  const items = useMemo(() => computeDeadlines(deadlineInputFromPlan(plan, baseInput)), [plan, baseInput]);
  const separation = parseDate(baseInput.terminationDate ?? baseInput.lastWorkingDay) ?? parseDate(plan.terminationDate);
  const cardPlan = useMemo(() => ({ ...plan, workState: plan.workState ?? baseInput.workState }), [plan, baseInput.workState]);
  const hasSeparationDate = !!(intake?.terminationDate || intake?.lastWorkingDay);
  // Keep reminder emails and the calendar feed in step when these dates change.
  useReminderSync(items, { enabled: !!userId && !!intake, healthConsent });

  useEffect(() => {
    const openAll = () => document.querySelectorAll("details").forEach((d) => d.setAttribute("open", ""));
    window.addEventListener("beforeprint", openAll);
    return () => window.removeEventListener("beforeprint", openAll);
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Deadlines"
        title="Your dates, in order"
        description="Every date here is worked out from fixed rules, and says where the rule comes from. Check each one against your own paperwork."
        actions={
          <>
            {items.some((i) => i.dueDate) && (
              <Button onClick={() => downloadDeadlinesIcs(items)}>
                <CalendarPlus aria-hidden /> Add to calendar
              </Button>
            )}
            <Button variant="outline" onClick={() => window.print()} className="print:hidden">
              <Printer aria-hidden /> Print
            </Button>
            <Button asChild variant="outline" className="print:hidden">
              <Link href="/app/plan">
                <ListChecks aria-hidden /> Action plan
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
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
            <DeadlineList items={items} />
          )}

          <div className="print:hidden">
            <AgreementPrompt items={items} />
          </div>

          {loaded && (
            <section aria-labelledby="situation-cards-heading" className="space-y-4">
              <h2 id="situation-cards-heading" className="text-sm font-medium text-muted-foreground">Rules for your situation</h2>
              <SituationCards
                plan={cardPlan}
                update={update}
                separation={separation}
                base={{ equityType: intake?.equityType, visaType: intake?.visaType, groupLayoff: baseInput.groupLayoff }}
              />
            </section>
          )}

          <p className="text-xs leading-relaxed text-muted-foreground">
            This is general information, not legal advice. Deadlines can differ by plan, state and agreement; when your documents give a different
            date, go by your documents. Rules last checked {longDate(RULES_LAST_CHECKED)}.
            {legalReviewCovers("deadlines") && LEGAL_REVIEW
              ? ` Reviewed by ${LEGAL_REVIEW.reviewer} (${LEGAL_REVIEW.licensedIn.join(", ")}) on ${longDate(LEGAL_REVIEW.date)}.`
              : ""}
          </p>
        </div>

        <aside className="space-y-4 print:hidden">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Make these dates exact</CardTitle>
              <CardDescription>These answers change your severance, health and pay timelines.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {loaded && <SituationForm plan={cardPlan} update={update} mode="extra" />}
              <p className="text-xs text-muted-foreground">Saved only in this browser, and cleared when you sign out.</p>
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
              {healthConsent && <p className="text-xs text-muted-foreground">Turning this off deletes the health details we hold.</p>}
              {consentError && <p className="text-xs text-destructive">{consentError}</p>}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
