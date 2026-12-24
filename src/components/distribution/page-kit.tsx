import Link from "next/link";
import { ArrowRight, FlaskConical, Lock } from "lucide-react";
import { RULES_LAST_CHECKED } from "@/lib/deadlines";
import { longDate } from "@/lib/rules/format";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CALCULATOR_PRIVACY_LINE, PAGE_REVIEW } from "./site";
import type { OfficialLink } from "./states";

export function PageShell({ children, className, width = "3xl" }: { children: React.ReactNode; className?: string; width?: "3xl" | "4xl" | "5xl" }) {
  const max = width === "5xl" ? "max-w-5xl" : width === "4xl" ? "max-w-4xl" : "max-w-3xl";
  return (
    <main className={cn("bg-background px-4 py-10 sm:px-6 sm:py-14", className)}>
      <div className={cn("mx-auto space-y-10", max)}>{children}</div>
    </main>
  );
}

export function PageIntro({ eyebrow, title, children }: { eyebrow?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="space-y-3">
      {eyebrow && <p className="text-sm font-medium text-primary">{eyebrow}</p>}
      <h1 className="text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">{title}</h1>
      {children && <div className="max-w-2xl space-y-2 text-lg text-muted-foreground text-pretty">{children}</div>}
    </header>
  );
}

export function Section({ id, title, children, className }: { id: string; title: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("space-y-4", className)}>
      <h2 id={id} className="text-xl font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PrivacyLine({ text = CALCULATOR_PRIVACY_LINE }: { text?: string }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground">
      <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      {text}
    </p>
  );
}

/** "Last reviewed by {name}, {date}" once a real person has reviewed; until then, the rules' check date. */
/**
 * `warnPage`: the WARN pages PAGE_REVIEW covers. Everywhere else the line says when we last
 * checked the rules, because that person hasn't reviewed those pages.
 */
export function ReviewLine({ className, warnPage = false }: { className?: string; warnPage?: boolean }) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      {warnPage && PAGE_REVIEW ? `Last reviewed by ${PAGE_REVIEW.name}, ${longDate(PAGE_REVIEW.date)}.` : `Rules last checked ${longDate(RULES_LAST_CHECKED)}.`} General
      information, not legal advice.
    </p>
  );
}

export function SampleDataBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <Alert variant="warning" icon={<FlaskConical aria-hidden />}>
      <AlertTitle>Sample data</AlertTitle>
      <AlertDescription>
        These notices are made up for development and testing. Real notices appear after the daily WARN pipeline runs. This page isn&apos;t indexed.
      </AlertDescription>
    </Alert>
  );
}

export function OfficialLinks({ links, className }: { links: OfficialLink[]; className?: string }) {
  return (
    <ul className={cn("space-y-2 text-sm", className)}>
      {links.map((l) => (
        <li key={`${l.url}-${l.label}`}>
          <ExternalTextLink href={l.url}>{l.label}</ExternalTextLink>
          {l.note && <span className="text-muted-foreground"> {l.note}</span>}
        </li>
      ))}
    </ul>
  );
}

export function FreePlanCta({ href = "/plan", title = "Make my full free plan", children }: { href?: string; title?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p className="font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">
          {children ?? "Every layoff deadline in order (severance, COBRA, unemployment, final pay, equity and visa), each with its source. No account needed."}
        </p>
      </div>
      <Button asChild className="shrink-0">
        <Link href={href}>
          {title} <ArrowRight aria-hidden />
        </Link>
      </Button>
    </div>
  );
}
