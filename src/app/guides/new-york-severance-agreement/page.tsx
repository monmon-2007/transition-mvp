import type { Metadata } from "next";
import Link from "next/link";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FreePlanCta, PageIntro, PageShell, PrivacyLine, Section } from "@/components/distribution/page-kit";
import { SeveranceReviewCalculator } from "@/components/distribution/calculators/SeveranceReviewCalculator";
import { GUIDES, guidePath } from "@/components/distribution/guides";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { FEDERAL_LINKS } from "@/components/distribution/states";
import { longDate } from "@/lib/rules/format";
import { NY_SEVERANCE, NY_SEVERANCE_LINKS, NY_SEVERANCE_STATUS } from "@/lib/rules/nySeverance";
import { BAR_FALLBACK, barReferralFor } from "@/lib/severance/barReferral";
import { NOT_A_SUBSTITUTE } from "@/lib/severance/copy";
import { EXAMPLE_PATH } from "@/lib/severance/startLink";

const guide = GUIDES["new-york-severance-agreement"];

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: guidePath(guide.slug) },
  openGraph: { title: guide.h1, description: guide.description, url: guidePath(guide.slug), images: [SHARE_IMAGE] },
};

const RULES: { rule: string; detail: string }[] = [
  {
    rule: "At least 21 days to decide",
    detail: "Your employer has to give you at least 21 calendar days to consider the agreement, and has to tell you so.",
  },
  {
    rule: "7 days to change your mind",
    detail: "You can revoke within 7 calendar days of signing. The agreement can't take effect until those 7 days are over.",
  },
  {
    rule: "You can sign sooner, if it's your choice",
    detail:
      "Signing before the 21 days end is allowed when you decide to knowingly and voluntarily. Your employer can't get you there with fraud, misleading statements, a threat to withdraw or change the 21 days, or different terms for signing early.",
  },
  {
    rule: "You have the right to talk to a lawyer",
    detail: "Your employer has to tell you that you can consult an attorney about the agreement.",
  },
  {
    rule: "An agreement that breaks these rules is void",
    detail:
      "The law calls it “void and unenforceable”. That covers the whole agreement, so ask a lawyer what it would mean for your severance payment before you rely on it.",
  },
];

const COVERED = [
  "Workers of any age. The federal rule covers only people 40 and older.",
  "Private employers and government agencies. The law sets no minimum company size.",
  "Agreements tied to losing your job that ask you to give up claims against your employer.",
  "Union members too, unless the agreement was negotiated under a union contract and says it waives this law.",
];

const OPEN_QUESTIONS = [
  "Offers you received before December 14, 2026, and offers made before a new start date.",
  "Whether a changed offer restarts the 21 days. The federal rule for workers 40 and older covers this; New York's law doesn't mention it.",
  "Remote work, such as living in New York while working for a company in another state.",
  "Which day the count starts. Our calculator counts from the day you received the agreement.",
];

const QUESTIONS = [
  "What is my deadline to sign, and can you confirm it in writing?",
  "How do I cancel after signing, and who do I send that to?",
  "If I'm asked to sign sooner, do the terms change if I take the full 21 days?",
];

const TH = "px-3 py-3 sm:px-4 text-left font-medium text-foreground";
const TD = "border-t border-border px-3 py-3 sm:px-4 align-top text-muted-foreground";

export default function NewYorkSeverancePage() {
  const nyc = barReferralFor("NY");
  return (
    <PageShell>
      <PageIntro eyebrow="Free guide · no account" title={guide.h1}>
        <p>
          A new New York law gives workers of any age at least 21 days to consider a severance agreement, and 7 days to cancel after signing. Its start date may still change.
        </p>
      </PageIntro>

      <Alert variant="warning">
        <AlertTitle>The start date isn&apos;t settled</AlertTitle>
        <AlertDescription className="space-y-2">
          <p>{NY_SEVERANCE_STATUS} An employment lawyer can tell you whether it covers your agreement.</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <ExternalTextLink href={NY_SEVERANCE_LINKS.memo.url}>{NY_SEVERANCE_LINKS.memo.label}</ExternalTextLink>
            <ExternalTextLink href={NY_SEVERANCE_LINKS.proposedStart.url}>{NY_SEVERANCE_LINKS.proposedStart.label}</ExternalTextLink>
          </p>
        </AlertDescription>
      </Alert>

      <Section id="dates" title="Work out your dates">
        <SeveranceReviewCalculator newYorkDefault="yes" linkPath={guidePath(guide.slug)} />
        <PrivacyLine />
      </Section>

      <Section id="law" title="What the law gives you">
        <dl className="space-y-5">
          {RULES.map((r) => (
            <div key={r.rule} className="space-y-1">
              <dt className="font-medium text-foreground">{r.rule}</dt>
              <dd className="text-[15px] leading-relaxed text-muted-foreground">{r.detail}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          It doesn&apos;t require your employer to offer severance, and it doesn&apos;t set an amount.
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <ExternalTextLink href={NY_SEVERANCE_LINKS.statute.url}>{NY_SEVERANCE_LINKS.statute.label}</ExternalTextLink>
          <ExternalTextLink href={NY_SEVERANCE_LINKS.bill.url}>{NY_SEVERANCE_LINKS.bill.label}</ExternalTextLink>
        </p>
      </Section>

      <Section id="compare" title="New York's law and the federal rule">
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-[15px]">
            <caption className="sr-only">Minimum days to consider and to cancel, by age</caption>
            <thead>
              <tr>
                <th scope="col" className={TH}>
                  Your age
                </th>
                <th scope="col" className={TH}>
                  Just you
                </th>
                <th scope="col" className={TH}>
                  Group layoff
                </th>
                <th scope="col" className={TH}>
                  To cancel
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className={`${TH} border-t border-border`}>
                  Under 40
                </th>
                <td className={TD}>21 days (New York)</td>
                <td className={TD}>21 days (New York)</td>
                <td className={TD}>7 days (New York)</td>
              </tr>
              <tr>
                <th scope="row" className={`${TH} border-t border-border`}>
                  40 or older
                </th>
                <td className={TD}>21 days (both)</td>
                <td className={TD}>45 days (federal)</td>
                <td className={TD}>7 days (both)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          The federal rule applies when you&apos;re asked to give up age-discrimination claims. It has been law for years, so it doesn&apos;t depend on New York&apos;s start date.{" "}
          <ExternalTextLink href={FEDERAL_LINKS.owbpaStatute.url}>{FEDERAL_LINKS.owbpaStatute.label}</ExternalTextLink>
        </p>
      </Section>

      <Section id="covered" title="Who it covers">
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted-foreground">
          {COVERED.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Section>

      <Section id="open" title="What the law doesn't answer">
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted-foreground">
          {OPEN_QUESTIONS.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </Section>

      <Section id="ask" title="What to ask HR">
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-foreground">
          {QUESTIONS.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </Section>

      <Section id="lawyer" title="Talking to a lawyer">
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          {nyc?.url ? (
            <>
              In New York City, the bar association runs a referral service: <ExternalTextLink href={nyc.url}>{nyc.name}</ExternalTextLink>. {nyc.fee_note} Elsewhere in the
              state, start with the <ExternalTextLink href={BAR_FALLBACK.url}>{BAR_FALLBACK.name}</ExternalTextLink>.
            </>
          ) : (
            <ExternalTextLink href={BAR_FALLBACK.url}>{BAR_FALLBACK.name}</ExternalTextLink>
          )}{" "}
          We aren&apos;t paid for these links.
        </p>
      </Section>

      <Section id="your-agreement" title="Reading your agreement">
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          NovaPivots can go through your own agreement and explain each clause next to its exact words, with questions for a lawyer. It doesn&apos;t say whether to sign.{" "}
          <Link href={EXAMPLE_PATH} className="font-medium text-primary underline-offset-2 hover:underline">
            Read a full example
          </Link>
          , or{" "}
          <Link href="/pricing" className="font-medium text-primary underline-offset-2 hover:underline">
            see what&apos;s free and what&apos;s paid
          </Link>
          .
        </p>
      </Section>

      <FreePlanCta />
      <div className="space-y-1 text-sm text-muted-foreground">
        <p>New York&apos;s law last checked {longDate(NY_SEVERANCE.checkedOn)}. General information, not legal advice.</p>
        <p>{NOT_A_SUBSTITUTE}</p>
      </div>
    </PageShell>
  );
}
