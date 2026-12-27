import { ArrowRight } from "lucide-react";
import { TrackedLink } from "@/components/landing/TrackedLink";
import { EXAMPLE_PATH } from "@/lib/severance/startLink";
import { toolPath } from "../calculators/registry";
import { guidePath } from "../guides";
import { Section } from "../page-kit";
import type { WarnStateCode } from "../states";

export type SeveranceLink = { id: string; label: string; detail: string; href: string };

/** The free severance pages. A page only about New York links to New York's own rules. */
export function severanceLinks(states: readonly WarnStateCode[]): SeveranceLink[] {
  const newYorkOnly = states.length === 1 && states[0] === "NY";
  return [
    newYorkOnly
      ? { id: "sign", label: "How long do I have to sign?", detail: "New York's new 21-day law, and what's still unsettled.", href: guidePath("new-york-severance-agreement") }
      : { id: "sign", label: "How long do I have to sign?", detail: "Work out your review period and the last day to cancel.", href: toolPath("severance-review-period-calculator") },
    { id: "offer", label: "Is my severance offer fair?", detail: "What each term generally means, and what to ask a lawyer.", href: guidePath("is-my-severance-offer-fair") },
    { id: "example", label: "See an example, explained", detail: "A made-up agreement, clause by clause, with questions to ask.", href: EXAMPLE_PATH },
  ];
}

/**
 * Links from a layoff page to the severance guides. It never says the employer is offering
 * severance: a WARN notice doesn't tell us that.
 */
export function SeveranceHelp({ states }: { states: readonly WarnStateCode[] }) {
  return (
    <Section id="severance" title="Got a severance agreement?">
      <p className="text-[15px] leading-relaxed text-muted-foreground">Before you sign, these are free to use and need no account.</p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {severanceLinks(states).map((l) => (
          <li key={l.id}>
            <TrackedLink
              href={l.href}
              location={`layoff-severance-${l.id}`}
              className="group flex h-full flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/40"
            >
              <span className="flex items-start justify-between gap-2 font-medium text-foreground group-hover:text-primary">
                {l.label}
                <ArrowRight className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
              </span>
              <span className="text-sm text-muted-foreground">{l.detail}</span>
            </TrackedLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
