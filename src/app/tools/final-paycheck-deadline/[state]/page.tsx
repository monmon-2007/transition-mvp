import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FinalPayCalculator } from "@/components/distribution/calculators/FinalPayCalculator";
import { FreePlanCta, OfficialLinks, PageIntro, PageShell, PrivacyLine, ReviewLine, Section } from "@/components/distribution/page-kit";
import { computeFinalPay, finalPayStateFromSlug, finalPayStateSlug, verifiedFinalPayStates } from "@/lib/rules/finalPay";
import { computePto } from "@/lib/rules/pto";
import { longDate } from "@/lib/rules/format";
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
  const name = US_STATES[code];
  const path = `/tools/final-paycheck-deadline/${slug}`;
  return {
    title: `${name} final paycheck deadline calculator`,
    description: `When final wages are due in ${name} after a layoff or firing, with the statute it comes from. Free, runs in your browser.`,
    alternates: { canonical: path },
  };
}

export default async function FinalPayStatePage({ params }: { params: Promise<{ state: string }> }) {
  const { state: slug } = await params;
  const code = stateFor(slug);
  if (!code) notFound();
  const name = US_STATES[code];
  // A sample date only to read the rule's provenance and links; the calculator does the real work.
  const sample = computeFinalPay(code, { lastDay: new Date(Date.UTC(2027, 0, 29)) })!;
  const pto = computePto(code);
  const links = [
    { label: sample.provenance.label, url: sample.provenance.url, verifiedOn: sample.provenance.verifiedOn },
    { label: `Contact ${sample.wageClaim.label}`, url: sample.wageClaim.url, verifiedOn: sample.provenance.verifiedOn },
  ];

  return (
    <PageShell>
      <PageIntro eyebrow="Free calculator · no account" title={`${name} final paycheck deadline`}>
        <p>
          In {name}, wages for an involuntary separation (a layoff or firing) are generally due {sample.ruleText}. Enter your dates to see yours,
          with the rule it comes from.
        </p>
      </PageIntro>

      <div className="space-y-3">
        <FinalPayCalculator state={code} stateName={name} />
        <PrivacyLine />
      </div>

      <Section id="how" title="How we calculate this">
        <div className="space-y-3 text-foreground">
          <p>
            Rule: {sample.ruleText} ({sample.provenance.citation}). Source checked {longDate(sample.provenance.verifiedOn)}.
            {sample.includesVacation ? " This includes accrued vacation." : ""}
          </p>
          <p>We don&apos;t add days for weekends or holidays unless the rule says so, so the date reads &ldquo;on or before&rdquo;.</p>
          {sample.penaltyNote && <p>{sample.penaltyNote}</p>}
          {sample.note && <p>{sample.note}</p>}
          {pto && pto.lines.length > 0 && <p>Unused vacation: {pto.lines[0]}</p>}
          <OfficialLinks links={links} />
        </div>
      </Section>

      <Section id="edge-cases" title="When it may differ">
        <ul className="list-disc space-y-2 pl-5 text-foreground">
          <li>If you resigned, different timing rules can apply.</li>
          <li>Commissions and bonuses can follow separate rules.</li>
          <li>If you worked remotely, the state where you performed the work usually applies; it can be unclear.</li>
          <li>Pay through a notice period or garden leave can change which day counts as your last day.</li>
        </ul>
      </Section>

      <FreePlanCta />
      <ReviewLine />
    </PageShell>
  );
}
