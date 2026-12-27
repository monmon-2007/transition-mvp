import { longDate } from "@/lib/rules/format";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { TrackedLink } from "@/components/landing/TrackedLink";
import { toolPath } from "../calculators/registry";
import { weekdayDate } from "../format";
import { Section } from "../page-kit";
import type { GroupFacts as Facts, GroupSource } from "./layoffGroups";

function Source({ source }: { source: GroupSource }) {
  return (
    <span className="block text-xs text-muted-foreground">
      Source: <ExternalTextLink href={source.url}>{source.label}</ExternalTextLink>
    </span>
  );
}

/** One group's own dates and pay rules for this layoff, each with its source. */
export function GroupFacts({ facts }: { facts: Facts }) {
  return (
    <Section id="group" title={facts.title}>
      <p className="text-[15px] leading-relaxed text-muted-foreground">{facts.intro}</p>
      <dl className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
        {facts.dates.map((d) => (
          <div key={d.date + d.title} className="grid gap-1 px-4 py-3 sm:grid-cols-[14.5rem_1fr]">
            <dt className="font-mono text-[13px] tabular-nums text-foreground">{weekdayDate(d.date)}</dt>
            <dd className="space-y-1">
              <span className="block font-medium text-foreground">{d.title}</span>
              <span className="block text-muted-foreground">{d.detail}</span>
              <Source source={d.source} />
            </dd>
          </div>
        ))}
      </dl>
      <ul className="space-y-3 text-[15px] leading-relaxed text-foreground">
        {[...facts.pay, ...(facts.others ? [facts.others] : [])].map((p) => (
          <li key={p.text} className="space-y-0.5">
            <span className="block">{p.text}</span>
            <Source source={p.source} />
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        Asked to sign a release?{" "}
        <TrackedLink
          href={toolPath("severance-review-period-calculator")}
          location="layoff-group-release"
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          Work out how long you have to decide
        </TrackedLink>
        . {facts.note} Checked {longDate(facts.checkedOn)}.
      </p>
    </Section>
  );
}
