import type { Metadata } from "next";
import Link from "next/link";
import { FreePlanCta, PageIntro, PageShell, ReviewLine, Section } from "@/components/distribution/page-kit";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { finalPayCases, finalPayStateSlug, verifiedFinalPayStates } from "@/lib/rules/finalPay";
import { US_STATES } from "@/lib/usStates";

const PATH = "/tools/final-paycheck-deadline";
const TITLE = "Final paycheck laws by state: when your last check is due";
const DESCRIPTION =
  "When your final paycheck is due if you're laid off, fired or quit, for each state, with the law it comes from. Work out your own date for free.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PATH, images: [SHARE_IMAGE] },
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function FinalPayIndexPage() {
  const states = verifiedFinalPayStates()
    .map((code) => ({ code, name: US_STATES[code], cases: finalPayCases(code)! }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <PageShell>
      <PageIntro eyebrow="Free · no account" title="Final paycheck laws by state">
        <p>
          Federal law{" "}
          <ExternalTextLink href="https://www.dol.gov/general/topic/wages/lastpaycheck">doesn&apos;t make employers pay you right away</ExternalTextLink>{" "}
          when a job ends. States set their own deadlines: some on your last day, many by the next regular payday. Pick yours to work out the date.
        </p>
      </PageIntro>

      <Section id="states" title="When your last paycheck is due">
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {states.map(({ code, name, cases }) => (
            <li key={code} className="space-y-1.5 px-5 py-4">
              <Link href={`${PATH}/${finalPayStateSlug(code)}`} className="font-medium text-primary underline-offset-2 hover:underline">
                {name} final paycheck law
              </Link>
              <dl className="grid gap-x-3 gap-y-0.5 text-sm sm:grid-cols-[9rem_1fr]">
                {cases.sameInvoluntary ? (
                  <Case label="Laid off or fired" text={cases.laidOff.ruleText} />
                ) : (
                  <>
                    <Case label="Fired" text={cases.fired.ruleText} />
                    <Case label="Laid off" text={cases.laidOff.ruleText} />
                  </>
                )}
                {cases.quit && cases.quit.same === null && <Case label="Quit" text={cases.quit.ruleText} />}
                {cases.quit?.same === "stated" && <Case label="Quit" text="the same deadline" />}
                {cases.quit?.same === "one_rule" && <Case label="Quit" text="no separate deadline found" />}
              </dl>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          We list a state only after checking its rule against the law itself or the state labor department. Where a line about quitting is missing, we
          haven&apos;t confirmed it.
        </p>
      </Section>
      <FreePlanCta />
      <ReviewLine />
    </PageShell>
  );
}

function Case({ label, text }: { label: string; text: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-foreground">{capitalize(text)}</dd>
    </>
  );
}
