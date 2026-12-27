import type { Metadata } from "next";
import Link from "next/link";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { FreePlanCta, PageIntro, PageShell, ReviewLine, Section } from "@/components/distribution/page-kit";
import { toolPath } from "@/components/distribution/calculators/registry";
import { GUIDES, guidePath } from "@/components/distribution/guides";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { FEDERAL_LINKS } from "@/components/distribution/states";
import { SOURCES } from "@/lib/deadlines";
import { VISA_RULES_CHECKED } from "@/lib/rules/visaStatus";
import { longDate } from "@/lib/rules/format";

const guide = GUIDES["what-to-do-after-a-layoff"];

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: guidePath(guide.slug) },
  openGraph: { title: guide.h1, description: guide.description, url: guidePath(guide.slug), images: [SHARE_IMAGE] },
};

const DOL_UNEMPLOYMENT = { label: "U.S. Department of Labor: Unemployment insurance", url: "https://www.dol.gov/general/topic/unemployment-insurance" };

type Step = {
  title: string;
  body: string;
  /** Our own page that works out the date or amount. */
  next?: { label: string; href: string };
  /** A second page of ours, for some readers only. */
  also?: { label: string; href: string };
  sources?: { label: string; url: string }[];
};

const PHASES: { id: string; title: string; steps: Step[] }[] = [
  {
    id: "first-days",
    title: "In the first few days",
    steps: [
      {
        title: "Write down three dates",
        body: "Your last day of employment, the day your health coverage ends, and the deadline to sign any severance agreement. Almost every other deadline counts from one of these. HR can confirm them in writing.",
      },
      {
        title: "Find out how long you have to sign",
        body: "The agreement sets the deadline. If you're 40 or older and it releases age-discrimination claims, federal law gives you at least 21 days to consider it (45 in a group layoff) and 7 days to cancel after signing. New York has a new law with similar time for workers of any age.",
        next: { label: "Work out your review period", href: toolPath("severance-review-period-calculator") },
        also: { label: "If you worked in New York", href: guidePath("new-york-severance-agreement") },
        sources: [FEDERAL_LINKS.owbpaStatute],
      },
      {
        title: "Save your own records",
        body: "Pay stubs, W-2s, your offer letter, equity grants and benefits information can be hard to reach once your work account closes. Leave confidential company files where they are.",
      },
    ],
  },
  {
    id: "first-week",
    title: "In the first week",
    steps: [
      {
        title: "File for unemployment",
        body: "File in the state where you worked, as soon as you can after your last day. Most states pay from the week you file, so waiting can cost you benefits. File even if you received severance: the state decides whether it affects your claim.",
        sources: [DOL_UNEMPLOYMENT],
      },
      {
        title: "Check when your final paycheck is due",
        body: "Federal law doesn't require it right away, but many states set a deadline. Some also require unused vacation to be paid out.",
        next: { label: "Look up your state's deadline", href: "/tools/final-paycheck-deadline" },
        sources: [FEDERAL_LINKS.lastPaycheck],
      },
      {
        title: "If you're on a work visa, find your grace period",
        body: `On an H-1B, L-1, O-1, TN or E visa, the current rule allows up to 60 days after your last day, or until your authorized stay ends if that's sooner. DHS has proposed ending this; as of ${longDate(VISA_RULES_CHECKED)}, that isn't final. An immigration attorney can advise you.`,
        next: { label: "Estimate your grace period", href: toolPath("h1b-grace-period-calculator") },
        sources: [FEDERAL_LINKS.graceRule, FEDERAL_LINKS.graceProposal],
      },
    ],
  },
  {
    id: "first-month",
    title: "In the first 30 days",
    steps: [
      {
        title: "Ask about a spouse's health plan",
        body: "If your spouse has coverage through work, that plan generally must let you ask to join for at least 30 days after yours ends. This is usually the shortest health coverage deadline.",
        sources: [SOURCES.spousePlan],
      },
      {
        title: "Work out how long your money lasts",
        body: "Count savings, severance after taxes and unemployment against your monthly spending. Knowing the number of months makes the other decisions easier.",
        next: { label: "Calculate your savings runway", href: toolPath("savings-runway-calculator") },
      },
    ],
  },
  {
    id: "first-two-months",
    title: "In the first 60 days",
    steps: [
      {
        title: "Choose your health coverage",
        body: "You generally have at least 60 days to elect COBRA and 60 days to pick a Marketplace plan. The two can start on different days. COBRA keeps your current plan at full price; a Marketplace plan may cost less, depending on your income.",
        next: { label: "Compare COBRA and Marketplace costs", href: toolPath("cobra-vs-marketplace") },
        sources: [FEDERAL_LINKS.cobra, FEDERAL_LINKS.marketplaceSep],
      },
      {
        title: "Check your stock options",
        body: "Vested options usually expire some time after you leave, often around 90 days; your grant documents set the date. Incentive stock options generally keep their tax treatment only if you exercise within 3 months.",
        sources: [SOURCES.iso],
      },
      {
        title: "Ask about any 401(k) loan",
        body: "Your plan may subtract an unpaid loan from your account, which can be taxed. You can generally avoid that by rolling over the same amount by your tax-return due date for that year.",
        sources: [SOURCES.loanOffset],
      },
    ],
  },
];

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "Can I get unemployment if I received severance?",
    a: "Often, but it depends on your state. Some states delay or reduce benefits while severance is being paid. Report it when you file, and the state will decide.",
  },
  {
    q: "Was my employer supposed to give me notice?",
    a: (
      <>
        Under the federal WARN Act, most employers with 100 or more employees must give 60 days&apos; notice of a mass layoff or plant closing. There are exceptions, and
        some states have their own rules. <ExternalTextLink href={FEDERAL_LINKS.warn.url}>{FEDERAL_LINKS.warn.label}</ExternalTextLink>
      </>
    ),
  },
  {
    q: "How do I know if my severance offer is fair?",
    a: (
      <>
        That&apos;s a question for an employment lawyer. <GuideLink /> covers what the terms generally mean and what to ask.
      </>
    ),
  },
];

function GuideLink() {
  return (
    <Link href={guidePath("is-my-severance-offer-fair")} className="font-medium text-primary underline-offset-2 hover:underline">
      Our severance guide
    </Link>
  );
}

export default function AfterALayoffPage() {
  return (
    <PageShell>
      <PageIntro eyebrow="Free guide · no account" title={guide.h1}>
        <p>These steps are in the order their deadlines usually arrive. Your exact dates depend on your last day, your state and your agreement.</p>
      </PageIntro>

      <FreePlanCta title="Get my exact dates">Enter your last day and state to turn these deadlines into dates, each with its source. No account needed.</FreePlanCta>

      {PHASES.map((phase) => (
        <Section key={phase.id} id={phase.id} title={phase.title}>
          <ul className="space-y-3">
            {phase.steps.map((step) => (
              <li key={step.title} className="space-y-2 rounded-xl border border-border bg-card p-5">
                <h3 className="font-medium text-foreground">{step.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted-foreground">{step.body}</p>
                {step.next && (
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <Link href={step.next.href} className="font-medium text-primary underline-offset-2 hover:underline">
                      {step.next.label}
                    </Link>
                    {step.also && (
                      <Link href={step.also.href} className="font-medium text-primary underline-offset-2 hover:underline">
                        {step.also.label}
                      </Link>
                    )}
                  </p>
                )}
                {step.sources && (
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Source:</span>
                    {step.sources.map((s) => (
                      <ExternalTextLink key={s.url} href={s.url}>
                        {s.label}
                      </ExternalTextLink>
                    ))}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Section>
      ))}

      <Section id="faq" title="Questions">
        <div className="space-y-5">
          {FAQ.map((f) => (
            <div key={f.q} className="space-y-1">
              <h3 className="font-medium text-foreground">{f.q}</h3>
              <p className="text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </Section>

      <p className="text-[15px] text-muted-foreground">
        Prefer paper?{" "}
        <Link href="/free-plan" className="font-medium text-primary underline-offset-2 hover:underline">
          Print the one-page checklist
        </Link>
        , with official links for your state.
      </p>
      <ReviewLine />
    </PageShell>
  );
}
