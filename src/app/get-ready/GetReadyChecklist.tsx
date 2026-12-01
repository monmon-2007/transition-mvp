"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { ANON_PLAN_KEY, usePlanInputs } from "@/lib/planInputs";
import { WARN_FALLBACK_LINK, warnListFor } from "@/lib/rules/warn";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { StateField } from "@/components/rules/fields";
import { ExternalTextLink } from "@/components/rules/RuleCard";

const ITEMS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "dates",
    title: "Know your dates",
    body: "Equity vesting and option terms, any ESPP purchase date, bonus payout dates, and your 401(k) vesting schedule.",
  },
  {
    id: "loan",
    title: "Check any 401(k) loan",
    body: "What your plan says happens to the loan if you leave. (If a loan is offset because your job ended, IRS rules generally allow a rollover until your tax-filing deadline, including extensions.)",
  },
  {
    id: "health",
    title: "Health coverage",
    body: "Note your deductible progress this year, any FSA balance and its deadlines, and whether you could join a spouse's plan (special enrollment usually has a window of at least 30 days after you lose coverage).",
  },
  {
    id: "visa",
    title: "If you're on a work visa",
    body: "Keep your I-94, approval notices and passport handy, and know your authorized-stay end date. Some people line up an immigration attorney in advance.",
  },
  {
    id: "money",
    title: "Money",
    body: (
      <>
        Estimate your monthly costs with the{" "}
        <Link href="/app/money" className="font-medium text-primary underline-offset-2 hover:underline">runway calculator</Link>.
      </>
    ),
  },
];

/** Edge 29: never asks for or accepts documents, and puts the company-files warning first. */
export function GetReadyChecklist() {
  const { inputs, update, loaded } = usePlanInputs(ANON_PLAN_KEY);
  const done = new Set(inputs.getReadyDone ?? []);
  const toggle = (id: string, on: boolean) => {
    const next = new Set(done);
    if (on) next.add(id);
    else next.delete(id);
    update({ getReadyDone: [...next] });
  };
  const list = warnListFor(inputs.workState) ?? WARN_FALLBACK_LINK;

  return (
    <div className="space-y-8">
      <section aria-labelledby="records-heading" className="space-y-3">
        <h2 id="records-heading" className="text-lg font-semibold text-foreground">1. Save records about you, the safe way</h2>
        <p className="text-foreground">
          Keep copies of documents about you that you already have the right to, such as your own pay stubs, W-2s, offer letter, benefits summaries
          and equity grant documents from your personal employee portal.
        </p>
        <Alert variant="warning">
          <AlertTriangle aria-hidden />
          <AlertTitle>Don&apos;t take company files</AlertTitle>
          <AlertDescription>
            Do not forward, download, photograph or copy company files, source code, customer data, internal documents or anything marked
            confidential, even if you created it. This can violate your agreements and has led to lawsuits. If you&apos;re unsure what you may keep,
            ask HR or an employment lawyer. Please don&apos;t upload company documents to NovaPivots.
          </AlertDescription>
        </Alert>
        {loaded && (
          <label className="flex items-center gap-2 text-sm text-foreground">
            <Checkbox checked={done.has("records")} onCheckedChange={(v) => toggle("records", v === true)} />
            Done
          </label>
        )}
      </section>

      <ol className="space-y-5" start={2}>
        {ITEMS.map((item, index) => (
          <li key={item.id} className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground">
              {index + 2}. {item.title}
            </h2>
            <p className="text-foreground">{item.body}</p>
            {loaded && (
              <label className="flex items-center gap-2 text-sm text-foreground">
                <Checkbox checked={done.has(item.id)} onCheckedChange={(v) => toggle(item.id, v === true)} />
                Done
              </label>
            )}
          </li>
        ))}
      </ol>

      <section aria-labelledby="warn-heading" className="space-y-3 rounded-lg border border-border p-4">
        <h2 id="warn-heading" className="text-lg font-semibold text-foreground">About layoff notices (WARN)</h2>
        <p className="text-foreground">
          Under the federal WARN Act, most employers with 100 or more employees must give 60 days&apos; notice of a mass layoff or plant closing,
          with some exceptions. Some states require more; New York requires 90 days for covered employers. States publish WARN notices online:{" "}
          <ExternalTextLink href={list.url}>{list.label}</ExternalTextLink>.
        </p>
        {loaded && (
          <div className="max-w-xs">
            <StateField label="Your state (optional)" value={inputs.workState} onChange={(v) => update({ workState: v })} />
          </div>
        )}
      </section>

      <p className="text-sm text-muted-foreground">
        Checkmarks are saved only in this browser. When a layoff happens, your{" "}
        <Link href="/plan" className="font-medium text-primary underline-offset-2 hover:underline">free deadline plan</Link> works out the dates.
      </p>
    </div>
  );
}
