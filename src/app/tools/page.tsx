import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TOOL_LIST, toolPath } from "@/components/distribution/calculators/registry";
import { GUIDE_LIST, guidePath } from "@/components/distribution/guides";
import { FreePlanCta, PageIntro, PageShell, PrivacyLine, ReviewLine, Section } from "@/components/distribution/page-kit";

export const metadata: Metadata = {
  title: "Free layoff calculators and guides",
  description: "Free calculators for COBRA, severance review, visa and savings questions after a layoff, plus plain guides. Each rule cites its source.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="Free · no account" title="Layoff calculators and guides">
        <p>Work out your dates and your money. Each page links to the rule behind it.</p>
      </PageIntro>
      <ul className="grid gap-4">
        {TOOL_LIST.map((t) => (
          <PageCard key={t.slug} href={toolPath(t.slug)} title={t.h1} short={t.short} />
        ))}
        <PageCard
          href="/tools/final-paycheck-deadline"
          title="Final paycheck laws by state"
          short="When your last paycheck is due if you're laid off, fired or quit, with the law behind it."
        />
      </ul>
      <PrivacyLine text="Calculators run in your browser; nothing is stored." />
      <Section id="guides" title="Guides">
        <ul className="grid gap-4">
          {GUIDE_LIST.map((g) => (
            <PageCard key={g.slug} href={guidePath(g.slug)} title={g.h1} short={g.short} />
          ))}
        </ul>
      </Section>
      <ReviewLine />
      <FreePlanCta />
    </PageShell>
  );
}

function PageCard({ href, title, short }: { href: string; title: string; short: string }) {
  return (
    <li>
      <Link
        href={href}
        className="group flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-card transition-colors hover:border-primary/40"
      >
        <span className="space-y-1">
          <span className="block font-medium text-foreground group-hover:text-primary">{title}</span>
          <span className="block text-sm text-muted-foreground">{short}</span>
        </span>
        <ArrowRight className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
      </Link>
    </li>
  );
}
