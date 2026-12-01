import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TOOL_LIST, toolPath } from "@/components/distribution/calculators/registry";
import { FreePlanCta, PageIntro, PageShell, PrivacyLine, ReviewLine } from "@/components/distribution/page-kit";

export const metadata: Metadata = {
  title: "Free layoff deadline calculators",
  description: "Free calculators for COBRA, severance review and visa grace-period dates after a layoff. Each date cites its rule. Runs in your browser.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="Free · no account" title="Layoff deadline calculators">
        <p>Each calculator works out dates from the rule behind them and links to that rule.</p>
      </PageIntro>
      <ul className="grid gap-4">
        {TOOL_LIST.map((t) => (
          <li key={t.slug}>
            <Link
              href={toolPath(t.slug)}
              className="group flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-card transition-colors hover:border-primary/40"
            >
              <span className="space-y-1">
                <span className="block font-medium text-foreground group-hover:text-primary">{t.h1}</span>
                <span className="block text-sm text-muted-foreground">{t.short}</span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
            </Link>
          </li>
        ))}
        <li>
          <Link
            href="/tools/final-paycheck-deadline"
            className="group flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-card transition-colors hover:border-primary/40"
          >
            <span className="space-y-1">
              <span className="block font-medium text-foreground group-hover:text-primary">Final paycheck deadline by state</span>
              <span className="block text-sm text-muted-foreground">When your last paycheck is due after a layoff, with the statute behind it.</span>
            </span>
            <ArrowRight className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
          </Link>
        </li>
      </ul>
      <PrivacyLine />
      <ReviewLine />
      <FreePlanCta />
    </PageShell>
  );
}
