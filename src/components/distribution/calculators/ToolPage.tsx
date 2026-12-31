import Link from "next/link";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { FreePlanCta, PageIntro, PageShell, PrivacyLine, ReviewLine, Section } from "../page-kit";
import { absoluteUrl } from "../site";
import { weekdayDate } from "../format";
import { EmbedSnippet } from "./EmbedSnippet";
import { embedPath, TOOL_LIST, toolPath, type ToolDef } from "./registry";

export type RuleExplainer = { rule: string; detail: React.ReactNode; links: { label: string; url: string }[] };
export type WorkedExample = { title: string; given: string; results: { label: string; iso?: string | null; /** For results that aren't dates. */ text?: string }[]; note?: string };
export type Faq = { q: string; a: React.ReactNode };

/**
 * Report edge 18 page layout: H1 mirroring the query, the tool above the fold, how we
 * calculate (each rule linked to its source), worked examples and edge cases, a short FAQ,
 * the review line, the privacy line, "Make my full free plan" and the embed code.
 */
export function ToolPage({
  tool,
  intro,
  calculator,
  summary,
  rules,
  examples,
  edgeCases,
  faq,
  checkedOn,
}: {
  tool: ToolDef;
  intro: React.ReactNode;
  calculator: React.ReactNode;
  /** The deadlines in one table, for readers who only need the rule. */
  summary?: { title: string; rows: { what: string; when: string }[] };
  rules: RuleExplainer[];
  examples: WorkedExample[];
  edgeCases: React.ReactNode[];
  faq: Faq[];
  /** When this page's own rules were checked, if later than the site-wide date. */
  checkedOn?: string;
}) {
  const related = TOOL_LIST.filter((t) => t.slug !== tool.slug);
  return (
    <PageShell>
      <PageIntro eyebrow="Free calculator · no account" title={tool.h1}>
        {intro}
      </PageIntro>

      <div className="space-y-3">
        {calculator}
        <PrivacyLine />
      </div>

      {summary && (
        <Section id="summary" title={summary.title}>
          <dl className="divide-y divide-border rounded-xl border border-border bg-card">
            {summary.rows.map((r) => (
              <div key={r.what} className="grid gap-x-4 gap-y-0.5 px-5 py-3 sm:grid-cols-[14rem_1fr]">
                <dt className="font-medium text-foreground">{r.what}</dt>
                <dd className="text-[15px] text-foreground">{r.when}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      <Section id="how" title="How we calculate this">
        <div className="space-y-5">
          {rules.map((r) => (
            <div key={r.rule} className="space-y-1.5">
              <h3 className="font-medium text-foreground">{r.rule}</h3>
              <div className="text-[15px] leading-relaxed text-muted-foreground">{r.detail}</div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {r.links.map((l) => (
                  <li key={l.url}>
                    <ExternalTextLink href={l.url}>{l.label}</ExternalTextLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section id="examples" title="Worked examples">
        <div className="grid gap-4 sm:grid-cols-2">
          {examples.map((ex) => (
            <div key={ex.title} className="space-y-2 rounded-lg border border-border bg-card p-4">
              <h3 className="font-medium text-foreground">{ex.title}</h3>
              <p className="text-sm text-muted-foreground">{ex.given}</p>
              <dl className="space-y-1 text-sm">
                {ex.results.map((r) => (
                  <div key={r.label} className="flex flex-wrap justify-between gap-x-3">
                    <dt className="text-muted-foreground">{r.label}</dt>
                    <dd className="font-mono tabular-nums text-foreground">{r.text ?? (r.iso ? weekdayDate(r.iso) : "No fixed date")}</dd>
                  </div>
                ))}
              </dl>
              {ex.note && <p className="text-xs text-muted-foreground">{ex.note}</p>}
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <h3 className="font-medium text-foreground">Edge cases</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted-foreground">
            {edgeCases.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="faq" title="Questions">
        <div className="space-y-5">
          {faq.map((f) => (
            <div key={f.q} className="space-y-1">
              <h3 className="font-medium text-foreground">{f.q}</h3>
              <div className="text-[15px] leading-relaxed text-muted-foreground">{f.a}</div>
            </div>
          ))}
        </div>
      </Section>

      <ReviewLine checkedOn={checkedOn} />

      <FreePlanCta />

      <Section id="embed" title="Add this calculator to your site">
        <p className="text-[15px] text-muted-foreground">
          Career centers, unions and resource pages can embed it for free. Copy the code below; the calculator runs in each visitor&apos;s browser.
        </p>
        <EmbedSnippet src={absoluteUrl(embedPath(tool.slug))} title={tool.h1} height={tool.embedHeight} />
      </Section>

      <nav aria-label="Other calculators" className="space-y-2 border-t border-border pt-6">
        <p className="text-sm font-medium text-foreground">Other free calculators</p>
        <ul className="space-y-1 text-sm">
          {related.map((t) => (
            <li key={t.slug}>
              <Link href={toolPath(t.slug)} className="font-medium text-primary underline-offset-2 hover:underline">
                {t.h1}
              </Link>
              <span className="text-muted-foreground"> · {t.short}</span>
            </li>
          ))}
        </ul>
      </nav>
    </PageShell>
  );
}
