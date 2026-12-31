import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FinalPayCalculator } from "@/components/distribution/calculators/FinalPayCalculator";
import { finalPayDescription, finalPayExample, finalPayTitle } from "@/components/distribution/finalPayPages";
import { longDateText } from "@/components/distribution/format";
import { FreePlanCta, OfficialLinks, PageIntro, PageShell, PrivacyLine, ReviewLine, Section } from "@/components/distribution/page-kit";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import {
  computeFinalPay,
  finalPayCases,
  finalPayStateFromSlug,
  finalPayStateSlug,
  finalPaySummary,
  verifiedFinalPayStates,
} from "@/lib/rules/finalPay";
import { computePto } from "@/lib/rules/pto";
import { longDate } from "@/lib/rules/format";
import { secondaryLine } from "@/lib/rules/provenance";
import { EXAMPLE_PATH } from "@/lib/severance/startLink";
import { US_STATES } from "@/lib/usStates";

/** Only states whose rule is checked against the statute or agency page get a public page. */
export function generateStaticParams() {
  return verifiedFinalPayStates().map((s) => ({ state: finalPayStateSlug(s) }));
}

export const dynamicParams = false;

function stateFor(slug: string): string | null {
  const code = finalPayStateFromSlug(slug);
  return code && verifiedFinalPayStates().includes(code) ? code : null;
}

export async function generateMetadata({ params }: { params: Promise<{ state: string }> }): Promise<Metadata> {
  const { state: slug } = await params;
  const code = stateFor(slug);
  if (!code) return {};
  const title = finalPayTitle(code);
  const description = finalPayDescription(code);
  const path = `/tools/final-paycheck-deadline/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: [SHARE_IMAGE] },
  };
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function FinalPayStatePage({ params }: { params: Promise<{ state: string }> }) {
  const { state: slug } = await params;
  const code = stateFor(slug);
  if (!code) notFound();
  const name = US_STATES[code];
  // A sample date only to read the rule's provenance and links; the calculator does the real work.
  const sample = computeFinalPay(code, { lastDay: new Date(Date.UTC(2027, 0, 14)) })!;
  const cases = finalPayCases(code)!;
  const summary = finalPaySummary(code)!;
  const example = finalPayExample(code);
  const pto = computePto(code);
  const ptoSecondary = pto ? secondaryLine(pto.provenance) : null;

  const rows = [
    ...(cases.sameInvoluntary
      ? [{ how: "Laid off or fired", ...cases.laidOff }]
      : [
          { how: "Fired", ...cases.fired },
          { how: "Laid off", ...cases.laidOff },
        ]),
    ...(cases.quit && cases.quit.same !== "one_rule" ? [{ how: "You quit", ruleText: cases.quit.ruleText, citation: cases.quit.citation }] : []),
  ];

  const quitSource = cases.quit?.sourceUrl ? { label: cases.quit.sourceLabel!, url: cases.quit.sourceUrl, verifiedOn: sample.provenance.verifiedOn } : null;
  const links = [
    { label: sample.provenance.label, url: sample.provenance.url, verifiedOn: sample.provenance.verifiedOn },
    ...(quitSource ? [quitSource] : []),
    ...(pto && !ptoSecondary && pto.provenance.url !== sample.provenance.url
      ? [{ label: pto.provenance.label, url: pto.provenance.url, verifiedOn: pto.provenance.verifiedOn }]
      : []),
  ];

  return (
    <PageShell>
      <div className="space-y-4">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link href="/tools" className="underline-offset-2 hover:underline">
            Free calculators
          </Link>{" "}
          <span aria-hidden>/</span>{" "}
          <Link href="/tools/final-paycheck-deadline" className="underline-offset-2 hover:underline">
            Final paycheck laws by state
          </Link>{" "}
          <span aria-hidden>/</span> <span aria-current="page">{name}</span>
        </nav>
        <PageIntro title={finalPayTitle(code)}>
          <p className="text-foreground">
            {summary.involuntary}
            {summary.quit ? ` ${summary.quit}` : ""}
          </p>
        </PageIntro>
      </div>

      <Section id="when" title={`When final pay is due in ${name}`}>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-border text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">How your job ended</th>
                <th scope="col" className="px-4 py-3 font-medium">Final pay is due</th>
                <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Law</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.how} className="align-top">
                  <th scope="row" className="px-4 py-3 font-medium text-foreground">{r.how}</th>
                  <td className="px-4 py-3 text-foreground">
                    {capitalize(r.ruleText)}
                    <span className="mt-1 block text-sm text-muted-foreground sm:hidden">{r.citation}</span>
                  </td>
                  <td className="hidden px-4 py-3 text-sm text-muted-foreground sm:table-cell">{r.citation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sample.includesVacation && <p className="text-foreground">Final pay includes the vacation you&apos;ve earned and haven&apos;t used.</p>}
        {/* Where laid off and fired differ, the note only explains the calculator's default, which its own hint covers. */}
        {sample.note && cases.sameInvoluntary && <p className="text-[15px] leading-relaxed text-muted-foreground">{sample.note}</p>}
      </Section>

      <Section id="calculator" title="Work out your date">
        <div className="space-y-3">
          <FinalPayCalculator state={code} stateName={name} />
          <PrivacyLine />
        </div>
        <div className="space-y-1 rounded-lg border border-border bg-card p-4 text-[15px]">
          <h3 className="font-medium text-foreground">Example</h3>
          <p className="text-muted-foreground">{example.given}</p>
          <ul className="space-y-1">
            {example.results.map((r) => (
              <li key={r.label} className="text-foreground">
                {r.label}: <span className="font-medium">on or before {longDateText(r.iso)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="late" title="If your final paycheck is late">
        <ol className="list-decimal space-y-2 pl-5 text-foreground">
          <li>Ask payroll in writing when it will be paid and how much it will be. Keep a copy.</li>
          <li>
            If it still doesn&apos;t arrive, you can contact{" "}
            <ExternalTextLink href={sample.wageClaim.url}>{sample.wageClaim.label}</ExternalTextLink>.{sample.claimNote ? ` ${sample.claimNote}` : ""}
          </li>
        </ol>
        {sample.penaltyNote && <p className="text-foreground">{sample.penaltyNote}</p>}
      </Section>

      {pto && pto.lines.length > 0 && (
        <Section id="vacation" title={`Unused vacation in ${name}`}>
          <div className="space-y-2 text-foreground">
            {pto.lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
            {ptoSecondary && <p className="text-sm text-muted-foreground">{ptoSecondary}</p>}
          </div>
        </Section>
      )}

      <Section id="how" title="How we work this out">
        <div className="space-y-3 text-foreground">
          <p>
            We read the rule from the source below on {longDate(sample.provenance.verifiedOn)}. We don&apos;t add days for weekends or holidays unless
            the rule says so, so every date reads &ldquo;on or before&rdquo;.
          </p>
          <OfficialLinks links={links} />
        </div>
      </Section>

      <Section id="edge-cases" title="When it may differ">
        <ul className="list-disc space-y-2 pl-5 text-foreground">
          {!cases.quit && <li>If you quit, a different deadline can apply. Your state labor department can tell you.</li>}
          <li>Commissions and bonuses can follow separate rules.</li>
          <li>Severance isn&apos;t part of your final paycheck. It&apos;s paid on the dates in your agreement.</li>
          <li>If you worked remotely, the state where you did the work usually applies; it can be unclear.</li>
          <li>Pay through a notice period can change which day counts as your last day.</li>
        </ul>
      </Section>

      <FreePlanCta />

      <nav aria-label="Related pages" className="space-y-2 border-t border-border pt-6">
        <p className="text-sm font-medium text-foreground">Next after a layoff</p>
        <ul className="space-y-1 text-sm">
          <RelatedLink href="/tools/cobra-deadline-calculator" title="COBRA deadline calculator" note="your 60 days to choose, and when the first payment is due" />
          <RelatedLink href="/tools/severance-review-period-calculator" title="Severance review period calculator" note="how long you have before you sign" />
          <RelatedLink href={EXAMPLE_PATH} title="Example severance agreement, explained" note="what each clause says, free" />
          <RelatedLink href="/tools/final-paycheck-deadline" title="Final paycheck laws in other states" note="compare the deadlines" />
        </ul>
      </nav>

      <ReviewLine checkedOn={sample.provenance.verifiedOn} />
    </PageShell>
  );
}

function RelatedLink({ href, title, note }: { href: string; title: string; note: string }) {
  return (
    <li>
      <Link href={href} className="font-medium text-primary underline-offset-2 hover:underline">
        {title}
      </Link>
      <span className="text-muted-foreground"> · {note}</span>
    </li>
  );
}
