import type { Metadata } from "next";
import Link from "next/link";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { FreePlanCta, PageIntro, PageShell, ReviewLine, Section } from "@/components/distribution/page-kit";
import { toolPath } from "@/components/distribution/calculators/registry";
import { GUIDES, guidePath } from "@/components/distribution/guides";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { FEDERAL_LINKS } from "@/components/distribution/states";
import { BAR_FALLBACK, findingALawyerParts } from "@/lib/severance/barReferral";
import { CLAUSE_LIBRARY, GENERAL_QUESTIONS, ITEMS_SOMETIMES_DISCUSSED, type ClauseType } from "@/lib/severance/clauseLibrary";
import { NOT_A_SUBSTITUTE } from "@/lib/severance/copy";
import { EXAMPLE_PATH } from "@/lib/severance/startLink";

const guide = GUIDES["is-my-severance-offer-fair"];

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: guidePath(guide.slug) },
  openGraph: { title: guide.h1, description: guide.description, url: guidePath(guide.slug), images: [SHARE_IMAGE] },
};

const EEOC = {
  label: "EEOC: Waivers of discrimination claims in severance agreements",
  url: "https://www.eeoc.gov/laws/guidance/qa-understanding-waivers-discrimination-claims-employee-severance-agreements",
};
const DOL_SEVERANCE = { label: "U.S. Department of Labor: Severance pay", url: "https://www.dol.gov/general/topic/wages/severancepay" };

const LAW: { rule: string; detail: string; source: { label: string; url: string } }[] = [
  {
    rule: "Federal wage law doesn't require severance",
    detail: "It's a matter of agreement between you and your employer, so there's no federal amount to compare an offer with. A contract, a company policy or state law may set one.",
    source: DOL_SEVERANCE,
  },
  {
    rule: "A release has to give you something extra",
    detail: "For giving up discrimination claims, you must receive something of value beyond what you're already entitled to. Wages you've already earned, for example, aren't extra.",
    source: EEOC,
  },
  {
    rule: "You keep the right to go to the EEOC",
    detail: "You can still file a discrimination charge after signing, and you can't be required to return the severance before you file one.",
    source: EEOC,
  },
  {
    rule: "At 40 or older, you get time to decide",
    detail: "A release of age-discrimination claims must give you at least 21 days to consider it (45 in a group layoff) and 7 days to cancel after signing. It must also advise you in writing to consult an attorney.",
    source: FEDERAL_LINKS.owbpaStatute,
  },
];

/** One question per term. The rest come with the reader's own agreement, inside the product. */
const TERMS: { id: string; title: string; types: ClauseType[] }[] = [
  { id: "receive", title: "What you'd receive", types: ["severance_payment", "bonus_commission", "benefits_cobra", "equity", "outplacement"] },
  { id: "give-up", title: "What you'd give up or agree to", types: ["release_of_claims", "non_compete", "non_solicitation", "non_disparagement", "confidentiality"] },
  { id: "timing", title: "Timing and what happens later", types: ["review_period", "revocation", "clawback_repayment", "cooperation", "reference_unemployment"] },
];

export default function SeveranceOfferPage() {
  const lawyer = findingALawyerParts();
  return (
    <PageShell>
      <PageIntro eyebrow="Free guide · no account" title={guide.h1}>
        <p>
          That depends on your job, your state and what you&apos;d give up by signing, so it&apos;s a question for an employment lawyer. This page helps you prepare: what the law
          sets, what each term generally means, and what to ask.
        </p>
      </PageIntro>

      <Section id="law" title="What federal law says">
        <dl className="space-y-5">
          {LAW.map((l) => (
            <div key={l.rule} className="space-y-1">
              <dt className="font-medium text-foreground">{l.rule}</dt>
              <dd className="space-y-1 text-[15px] leading-relaxed text-muted-foreground">
                <p>{l.detail}</p>
                <p className="text-sm">
                  <ExternalTextLink href={l.source.url}>{l.source.label}</ExternalTextLink>
                </p>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-[15px] text-muted-foreground">
          The{" "}
          <Link href={toolPath("severance-review-period-calculator")} className="font-medium text-primary underline-offset-2 hover:underline">
            review period calculator
          </Link>{" "}
          turns those days into dates.{" "}
          If you worked in New York, a{" "}
          <Link href={guidePath("new-york-severance-agreement")} className="font-medium text-primary underline-offset-2 hover:underline">
            new state law
          </Link>{" "}
          gives similar time at any age.
        </p>
      </Section>

      {TERMS.map((group) => (
        <Section key={group.id} id={group.id} title={group.title}>
          <ul className="space-y-3">
            {group.types.map((type) => {
              const term = CLAUSE_LIBRARY[type];
              return (
                <li key={type} className="space-y-2 rounded-xl border border-border bg-card p-5">
                  <h3 className="font-medium text-foreground">{term.title}</h3>
                  <p className="text-[15px] leading-relaxed text-muted-foreground">{term.covers}</p>
                  <p className="text-[15px] leading-relaxed text-foreground">
                    <span className="font-medium">A question to ask:</span> {term.questions[0]}
                  </p>
                </li>
              );
            })}
          </ul>
        </Section>
      ))}

      <Section id="discuss" title="What people sometimes discuss before signing">
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted-foreground">
          {ITEMS_SOMETIMES_DISCUSSED.items.map((item) => (
            <li key={item} className="first-letter:uppercase">
              {item}
            </li>
          ))}
        </ul>
        <p className="text-[15px] text-muted-foreground">{ITEMS_SOMETIMES_DISCUSSED.outro}</p>
      </Section>

      <Section id="lawyer" title="Talking to a lawyer">
        <p className="text-[15px] text-muted-foreground">Bring the full agreement, your offer letter and any equity documents. Three questions to start with:</p>
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-foreground">
          {GENERAL_QUESTIONS.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          {lawyer.before}
          <ExternalTextLink href={BAR_FALLBACK.url}>{BAR_FALLBACK.name}</ExternalTextLink>
          {lawyer.after}
        </p>
      </Section>

      <Section id="your-agreement" title="Your own agreement">
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          The terms above are general. NovaPivots can also go through your own agreement and explain each clause next to its exact words, with questions for a lawyer. It
          doesn&apos;t say whether the offer is fair or whether to sign.{" "}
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
      <div className="space-y-1">
        <ReviewLine />
        <p className="text-sm text-muted-foreground">{NOT_A_SUBSTITUTE}</p>
      </div>
    </PageShell>
  );
}
