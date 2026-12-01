import type { Metadata } from "next";
import Link from "next/link";
import { FreePlanCta, PageIntro, PageShell, ReviewLine } from "@/components/distribution/page-kit";
import { computeFinalPay, finalPayStateSlug, verifiedFinalPayStates } from "@/lib/rules/finalPay";
import { US_STATES } from "@/lib/usStates";

export const metadata: Metadata = {
  title: "Final paycheck deadline by state",
  description: "When your last paycheck is due after a layoff, by state, with the statute each rule comes from. Free calculators that run in your browser.",
  alternates: { canonical: "/tools/final-paycheck-deadline" },
};

export default function FinalPayIndexPage() {
  const states = verifiedFinalPayStates()
    .map((code) => ({ code, name: US_STATES[code], rule: computeFinalPay(code, { lastDay: new Date(Date.UTC(2027, 0, 29)) })!.ruleText }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <PageShell>
      <PageIntro eyebrow="Free calculators · no account" title="Final paycheck deadline by state">
        <p>
          These states&apos; rules are checked against the statute or the state labor department. For other states, your free plan shows the rule
          with its source and says when it rests on a payroll-company summary.
        </p>
      </PageIntro>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {states.map((s) => (
          <li key={s.code} className="px-5 py-4">
            <Link href={`/tools/final-paycheck-deadline/${finalPayStateSlug(s.code)}`} className="font-medium text-primary underline-offset-2 hover:underline">
              {s.name}
            </Link>
            <p className="mt-1 text-sm text-muted-foreground">Due {s.rule}.</p>
          </li>
        ))}
      </ul>
      <FreePlanCta />
      <ReviewLine />
    </PageShell>
  );
}
