"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { CalendarClock, CalendarPlus, Lock, Printer, RotateCcw } from "lucide-react";
import { computeDeadlines, legalReviewCovers, LEGAL_REVIEW, RULES_LAST_CHECKED } from "@/lib/deadlines";
import { parseDate } from "@/lib/deadlines/dates";
import { longDate } from "@/lib/rules/format";
import { analytics } from "@/lib/analytics";
import { ANON_PLAN_KEY, deadlineInputFromPlan, isUntouchedPlan, usePlanInputs, type PlanInputs } from "@/lib/planInputs";
import { US_STATES } from "@/lib/usStates";
import { AgreementPrompt } from "@/components/deadlines/AgreementPrompt";
import { DeadlineList, downloadDeadlinesIcs } from "@/components/deadlines/DeadlineList";
import UnemploymentEstimator from "@/components/dashboard/UnemploymentEstimator";
import { MoneyCards, SituationCards } from "@/components/rules/RuleCards";
import { SituationForm } from "@/components/rules/SituationForm";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

/** "example-robotics" -> "Example Robotics" (notice links carry the company's URL slug). */
function companyName(slug: string): string {
  return slug.split("-").map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");
}

function possessive(name: string): string {
  return name.endsWith("s") ? `${name}'` : `${name}'s`;
}

export const FREE_PLAN_PRIVACY_LINE =
  "Your free plan is calculated in your browser. We don't receive or store your dates unless you ask for email reminders.";

/**
 * The no-account plan (report edge 5). Everything here runs in the browser: no server
 * action, API route or log receives the dates. The plan is kept in localStorage (inside
 * try/catch, so the page still works when storage is blocked), the .ics file is built
 * locally, and printing uses the browser's own "Save as PDF". The page is marked
 * ph-no-capture so analytics autocapture never records its dates or answers. The three plan
 * events (started, completed, saved) are sent by hand, with no properties.
 */
export function FreePlan() {
  const { inputs: plan, update: save, clear, loaded, persisted } = usePlanInputs(ANON_PLAN_KEY);
  const separation = parseDate(plan.terminationDate);
  const items = useMemo(() => computeDeadlines(deadlineInputFromPlan(plan)), [plan]);
  const hasDated = items.some((i) => i.dueDate);

  // Each event at most once per visit. "Completed" means the plan shows at least one date.
  const answeredThisVisit = useRef(false);
  const completedThisVisit = useRef(false);
  const update = useCallback(
    (patch: Partial<PlanInputs>) => {
      if (!answeredThisVisit.current && isUntouchedPlan(plan)) analytics.freePlanStarted();
      // Someone returning to a plan that already has dates finished it on an earlier visit.
      if (!answeredThisVisit.current && hasDated && !isUntouchedPlan(plan)) completedThisVisit.current = true;
      answeredThisVisit.current = true;
      save(patch);
    },
    [plan, hasDated, save],
  );
  useEffect(() => {
    if (!answeredThisVisit.current || completedThisVisit.current || !hasDated) return;
    completedThisVisit.current = true;
    analytics.freePlanCompleted();
  }, [hasDated, plan]);

  // Notice pages link here as /plan?state=ca&date=2027-01-15&company=acme (public notice data
  // only). Prefill empty fields from it, then drop the parameters from the address bar.
  useEffect(() => {
    if (!loaded) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.has("state") && !params.has("date") && !params.has("company")) return;
    const state = (params.get("state") ?? "").toUpperCase();
    const date = params.get("date") ?? "";
    const company = (params.get("company") ?? "").toLowerCase();
    const patch: Partial<PlanInputs> = {};
    if (/^[A-Z]{2}$/.test(state) && US_STATES[state] && !plan.workState) patch.workState = state;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && parseDate(date) && !plan.terminationDate) {
      patch.terminationDate = date;
      patch.prefilledFrom = { company: /^[a-z0-9-]{1,80}$/.test(company) ? company : null, date };
    }
    if (Object.keys(patch).length) save(patch);
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
  }, [loaded, plan.workState, plan.terminationDate, save]);

  useEffect(() => {
    // Closed <details> don't print; open them so the PDF shows how each date was worked out.
    const openAll = () => document.querySelectorAll("details").forEach((d) => d.setAttribute("open", ""));
    window.addEventListener("beforeprint", openAll);
    return () => window.removeEventListener("beforeprint", openAll);
  }, []);

  return (
    <main className="ph-no-capture bg-background px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="space-y-3">
          <p className="text-sm font-medium text-primary">Free plan · no account needed</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Your layoff deadlines, in order</h1>
          <p className="text-lg text-muted-foreground">
            Answer what you know. Every date says how it was worked out and where the rule comes from, so you can check it against your own
            paperwork.
          </p>
          <p className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground">
            <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {FREE_PLAN_PRIVACY_LINE}
          </p>
        </header>

        {plan.prefilledFrom && plan.prefilledFrom.date === plan.terminationDate && (
          <Alert>
            <AlertDescription>
              We started your plan from {plan.prefilledFrom.company ? possessive(companyName(plan.prefilledFrom.company)) : "a"} public WARN notice, using its
              effective date ({longDate(plan.prefilledFrom.date)}) as your last day. If your last day is different, change it below.
            </AlertDescription>
          </Alert>
        )}

        {!persisted && (
          <Alert variant="warning">
            <AlertDescription>Your browser is blocking storage, so this plan won&apos;t be kept after you leave. Everything still works for this visit.</AlertDescription>
          </Alert>
        )}

        <Card className="print:hidden">
          <CardHeader>
            <CardTitle className="text-base">Your answers</CardTitle>
            <CardDescription>Saved only in this browser. Leave anything blank you don&apos;t know yet.</CardDescription>
          </CardHeader>
          <CardContent>{loaded && <SituationForm plan={plan} update={update} mode="full" />}</CardContent>
        </Card>

        <div className="flex flex-wrap gap-2 print:hidden">
          <Button
            onClick={() => {
              downloadDeadlinesIcs(items);
              analytics.freePlanSaved();
            }}
            disabled={!hasDated}
          >
            <CalendarPlus aria-hidden /> Add to calendar
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              analytics.freePlanSaved();
              window.print();
            }}
            disabled={items.length === 0}
          >
            <Printer aria-hidden /> Print / Save as PDF
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              if (window.confirm("Clear everything you entered in this browser?")) clear();
            }}
          >
            <RotateCcw aria-hidden /> Clear my plan
          </Button>
        </div>

        <div className="space-y-6">
          {items.length === 0 ? (
            <EmptyState
              icon={<CalendarClock />}
              title="Add your last day of work"
              description="Your deadlines appear here as soon as you enter it."
            />
          ) : (
            <DeadlineList items={items} />
          )}
          <div className="print:hidden">
            <AgreementPrompt items={items} publicPlan />
          </div>
        </div>

        {loaded && (
          <section aria-labelledby="situation-heading" className="space-y-4">
            <h2 id="situation-heading" className="text-xl font-semibold text-foreground">Rules for your situation</h2>
            <SituationCards plan={plan} update={update} separation={separation} />
          </section>
        )}

        {loaded && (
          <section aria-labelledby="money-heading" className="space-y-4">
            <h2 id="money-heading" className="text-xl font-semibold text-foreground">Money</h2>
            <UnemploymentEstimator plan={plan} update={update} />
            <MoneyCards plan={plan} update={update} separation={separation} />
          </section>
        )}

        <Card className="print:hidden">
          <CardHeader>
            <CardTitle className="text-base">Want reminders before each date?</CardTitle>
            <CardDescription>
              Email reminders need a free account. Thinking a layoff may be coming? See the{" "}
              <Link href="/get-ready" className="font-medium text-primary underline-offset-2 hover:underline">getting-ready checklist</Link>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/register">Create a free account</Link>
            </Button>
          </CardContent>
        </Card>

        <p className="text-xs leading-relaxed text-muted-foreground">
          This is general information, not legal, tax or financial advice. Deadlines can differ by plan, state and agreement; when your documents
          give a different date, go by your documents. Rules last checked {longDate(RULES_LAST_CHECKED)}.
          {legalReviewCovers("plan") && LEGAL_REVIEW ? ` Reviewed by ${LEGAL_REVIEW.reviewer} (${LEGAL_REVIEW.licensedIn.join(", ")}) on ${longDate(LEGAL_REVIEW.date)}.` : ""}
        </p>
      </div>
    </main>
  );
}
