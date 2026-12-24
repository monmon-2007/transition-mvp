import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import { PageIntro, PageShell, Section } from "@/components/distribution/page-kit";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { TrackedLink } from "@/components/landing/TrackedLink";
import { ClauseCard } from "@/components/severance/ClauseCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PASS_PRICE_USD, PRICE_STRING } from "@/lib/pricing";
import { longDate } from "@/lib/rules/format";
import { DOCUMENTS } from "@/lib/severance/briefNotes";
import { AI_RESULT_BANNER, BRIEF_FOOTER, BRIEF_NOTICE } from "@/lib/severance/copy";
import {
  EXAMPLE_CLAUSES, EXAMPLE_DATES, EXAMPLE_DATES_IN_ORDER, EXAMPLE_HEADER, EXAMPLE_INTRO, EXAMPLE_PARTIES, EXAMPLE_QUESTIONS, EXAMPLE_READ_ON,
  EXAMPLE_SECTIONS, exampleClause,
} from "@/lib/severance/exampleAgreement";
import { AGREEMENT_START_HREF, EXAMPLE_PATH } from "@/lib/severance/startLink";

const TITLE = "Example severance agreement, explained clause by clause";
const DESCRIPTION =
  "A made-up severance agreement and everything NovaPivots shows for it: every date, each clause in its exact words with questions to ask, and the brief to take to a lawyer. No sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: EXAMPLE_PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: EXAMPLE_PATH, images: [SHARE_IMAGE] },
};

const FREE_CLAUSES = 2;

function Tier({ pass }: { pass?: boolean }) {
  return <Badge variant={pass ? "solid" : "neutral"}>{pass ? `With the $${PASS_PRICE_USD} pass` : "Free"}</Badge>;
}

function DatesTable({ rows, source }: { rows: typeof EXAMPLE_DATES; source?: boolean }) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr>
          <th className="py-1.5 pr-3 font-medium">Date</th>
          <th className="py-1.5 pr-3 font-medium">What it is</th>
          {source && <th className="hidden py-1.5 font-medium sm:table-cell">Source</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((d) => (
          <tr key={d.label} className="border-t border-border align-top">
            <td className="py-2 pr-3 whitespace-nowrap text-foreground">{d.date ? longDate(d.date) : "Depends"}</td>
            <td className="py-2 pr-3 text-foreground">
              {d.label}
              <span className="block text-muted-foreground">&ldquo;{d.sourceQuote}&rdquo;</span>
            </td>
            {source && <td className="hidden py-2 whitespace-nowrap text-muted-foreground sm:table-cell">Agreement, page {d.sourcePage}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BriefPart({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-7">
      <h3 className="mb-2 border-b border-border pb-1.5 text-base font-semibold text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function StartButton({ location }: { location: string }) {
  return (
    <Button asChild size="lg">
      <TrackedLink href={AGREEMENT_START_HREF} location={location}>
        See what my agreement says <ArrowRight aria-hidden />
      </TrackedLink>
    </Button>
  );
}

/** Public, static example of the product's output, so a visitor can see what the pass buys before signing up. */
export default function ExampleAgreementPage() {
  const signBy = EXAMPLE_DATES.find((d) => d.label === "Sign-by date");
  const revocation = EXAMPLE_DATES.find((d) => d.label === "Revocation period");
  const { consideration, governingLaw } = EXAMPLE_HEADER;
  return (
    <PageShell width="4xl">
      <div className="space-y-5">
        <PageIntro eyebrow="Example · no sign-up" title="A severance agreement, explained clause by clause">
          <p>
            This is what NovaPivots gives you for one agreement: the dates in it, each clause in its exact words with questions to ask, and a brief to take to a lawyer.
          </p>
        </PageIntro>
        <p className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            The company, the person and the terms are made up, so don&apos;t use them as a template or a benchmark. The dates, quotes and summaries are what NovaPivots returned when we uploaded
            this agreement on {longDate(EXAMPLE_READ_ON)}.
          </span>
        </p>
        <nav aria-label="On this page" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
          {[["agreement", "The agreement"], ["dates", "Every date"], ["clauses", "Every clause"], ["brief", "The brief"]].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="text-primary underline-offset-2 hover:underline">{label}</a>
          ))}
        </nav>
      </div>

      <Section id="agreement" title="The agreement" className="scroll-mt-20">
        <div className="space-y-3 rounded-xl border border-border bg-card p-5 text-[15px] leading-relaxed text-foreground sm:p-7">
          <p className="font-semibold">Separation Agreement and General Release</p>
          <p>{EXAMPLE_INTRO}</p>
          <ol className="space-y-3">
            {EXAMPLE_SECTIONS.map((s, i) => (
              <li key={s.heading}>
                <span className="font-medium">{i + 1}. {s.heading}.</span> {s.text}
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section id="dates" title={<span className="flex flex-wrap items-center gap-3">Every date in it <Tier /></span>} className="scroll-mt-20">
        <p className="text-[15px] text-muted-foreground">
          {EXAMPLE_DATES.length} dates and time limits, in order, each with the words it came from. &ldquo;Depends&rdquo; means the agreement counts from another day, such as the day you sign.
        </p>
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <DatesTable rows={EXAMPLE_DATES_IN_ORDER} />
        </div>
      </Section>

      <Section id="clauses" title={<span className="flex flex-wrap items-center gap-3">Every clause, explained <Tier pass /></span>} className="scroll-mt-20">
        <p className="text-[15px] text-muted-foreground">
          All {EXAMPLE_CLAUSES.length} clauses, with the exact words, what that kind of clause generally covers and questions to ask. The free preview explains {FREE_CLAUSES} of them.
        </p>
        <div className="gap-4 md:columns-2">
          {EXAMPLE_CLAUSES.map((c) => (
            <div key={c.id} className="mb-4 break-inside-avoid">
              <ClauseCard clause={c} scannedPages={[]} />
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{AI_RESULT_BANNER}</p>
      </Section>

      <Section id="brief" title={<span className="flex flex-wrap items-center gap-3">The brief you take to a lawyer <Tier pass /></span>} className="scroll-mt-20">
        <p className="text-[15px] text-muted-foreground">
          One document to print or save as a PDF. You tick the questions you want and add your own, plus a timeline of what happened.
        </p>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-8">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Brief for a consultation with a lawyer</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{EXAMPLE_PARTIES.employee}</p>
          <p className="mt-2 rounded-md border border-border px-3 py-2 text-sm text-foreground">{BRIEF_NOTICE}</p>
          <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {[["Employer", EXAMPLE_PARTIES.employer], ["Last day", longDate(EXAMPLE_DATES[0].date)], ["Prepared", longDate(EXAMPLE_READ_ON)]].map(([k, v]) => (
              <div key={k} className="flex gap-2"><dt className="text-muted-foreground">{k}:</dt><dd className="text-foreground">{v}</dd></div>
            ))}
          </dl>

          <BriefPart title="Key dates"><DatesTable rows={EXAMPLE_DATES_IN_ORDER.filter((d) => d.date)} source /></BriefPart>

          <BriefPart title="Agreement summary">
            <dl className="grid gap-y-2 text-sm">
              {[
                ["What it says you receive", `${consideration.amount}, ${consideration.schedule}`],
                ["Benefits continuation", exampleClause("benefits_cobra").paraphrase],
                ["Equity", exampleClause("equity").paraphrase],
                ["Governing law", governingLaw],
                ["Sign by", `${longDate(signBy?.date)}: ${signBy?.dateOrRule}`],
                ["Revocation window", revocation?.dateOrRule],
              ].map(([k, v]) => (
                <div key={k} className="grid gap-1 sm:grid-cols-[12rem_1fr]"><dt className="text-muted-foreground">{k}</dt><dd className="text-foreground">{v}</dd></div>
              ))}
            </dl>
          </BriefPart>

          <BriefPart title="Clause inventory">
            <p className="text-sm text-muted-foreground">
              All {EXAMPLE_CLAUSES.length} clauses with their page, exact words, general explanation and questions, as shown above: {EXAMPLE_CLAUSES.map((c) => c.title.toLowerCase().replace("cobra", "COBRA").replace("agreement", "Agreement")).join("; ")}.
            </p>
          </BriefPart>

          <BriefPart title="My questions">
            <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
              {EXAMPLE_QUESTIONS.map((q) => <li key={q}>{q}</li>)}
            </ul>
          </BriefPart>

          <BriefPart title="Documents to bring">
            <ul className="list-disc space-y-1 pl-5 text-sm text-foreground sm:columns-2">
              {DOCUMENTS.map((d) => <li key={d.key}>{d.label}</li>)}
            </ul>
          </BriefPart>
          <p className="mt-8 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">{BRIEF_FOOTER}</p>
        </div>
      </Section>

      <Section id="yours" title="See your own" className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Upload your agreement and get every date and {FREE_CLAUSES} clauses explained for free. The rest comes with the Severance Pass: {PRICE_STRING}. NovaPivots doesn&apos;t tell you whether an offer is fair or whether to
          sign; an employment lawyer can.
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <StartButton location="example" />
          <Link href="/plan" className="text-sm font-medium text-primary underline-offset-2 hover:underline">No agreement yet? Build a free deadline plan</Link>
        </div>
        <p className="text-sm text-muted-foreground">
          Needs a free account. Your file is stored encrypted, and you can delete it any time.{" "}
          <Link href="/trust" className="underline hover:text-foreground">How we handle it</Link>
        </p>
      </Section>
      <p className="text-sm text-muted-foreground">General information, not legal advice.</p>
    </PageShell>
  );
}
