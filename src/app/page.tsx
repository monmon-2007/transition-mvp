import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileCheck2, ListChecks, Quote, Scale } from "lucide-react";
import PricingPlans from "@/components/pricing/PricingPlans";
import { LogoLockup } from "@/components/Logo";
import { QuestionLinks } from "@/components/landing/QuestionLinks";
import { TopoBackdrop } from "@/components/landing/Topo";
import { TrackedLink } from "@/components/landing/TrackedLink";
import { CookieChoicesButton } from "@/components/CookieChoicesButton";
import { WaypointDate } from "@/components/deadlines/WaypointDate";
import { Button } from "@/components/ui/button";
import { FOUNDER_NAME, FOUNDER_STORY } from "@/lib/founder";
import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";
import { longDate } from "@/lib/rules/format";
import { explainerFor } from "@/lib/severance/clauseLibrary";
import { EXAMPLE_CLAUSES, EXAMPLE_DATES, EXAMPLE_DATES_IN_ORDER, EXAMPLE_QUESTIONS, exampleClause } from "@/lib/severance/exampleAgreement";
import { AGREEMENT_START_HREF, EXAMPLE_PATH } from "@/lib/severance/startLink";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "NovaPivots",
  url: "https://www.novapivots.com",
  description:
    "NovaPivots explains your own severance agreement clause by clause, in its exact words, and gives you questions to ask HR or a lawyer before you sign. A free plan puts your severance, health coverage, unemployment, equity and visa dates in order.",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: [
    { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Free agreement preview, deadline plan, calculators and job-search tools" },
    {
      "@type": "Offer",
      price: String(PASS_PRICE_USD),
      priceCurrency: "USD",
      description: `Severance Pass: one-time payment for ${PASS_DAYS} days: every clause in your agreement explained, questions for a lawyer and a printable brief; no subscription`,
    },
  ],
  featureList: [
    "Severance agreement clauses explained in plain language, with their exact words",
    "Questions to ask HR or a lawyer, clause by clause",
    "A brief to print and take to a lawyer",
    "Deadline plan for severance, COBRA, unemployment, equity and visas",
    "Financial runway and COBRA-vs-Marketplace calculators",
  ],
};

const SAMPLE_TRAIL = [
  { iso: "2026-03-06", title: "File for unemployment", note: "Most states pay from the week you file", signal: true },
  { iso: "2026-03-20", title: "Severance review period ends", note: "21 days, from your agreement", signal: true },
  { iso: "2026-04-29", title: "Pick COBRA or a Marketplace plan", note: "60 days from coverage ending", signal: false },
  { iso: "2026-05-28", title: "Last day to exercise options", note: "90-day window, check your grant", signal: false },
];

const STEPS = [
  {
    n: "01",
    title: "Upload your agreement",
    body: "A PDF or Word file. It's stored encrypted, and you can delete it any time.",
  },
  {
    n: "02",
    title: "See what it says",
    body: "Every date in it, and each clause in its exact words, with what that kind of clause generally covers.",
  },
  {
    n: "03",
    title: "Go in with questions",
    body: "Pick the ones you want to ask HR or a lawyer, and print them in a brief you can hand over.",
  },
];

const WHY_NOT_CHATGPT = [
  {
    icon: Quote,
    title: "The quotes are checked",
    body: "Every quote is compared with your document's text before you see it. If the words don't match, we don't show them; we point you to the page instead.",
  },
  {
    icon: FileCheck2,
    title: "The explanations are written in advance",
    body: "What each kind of clause generally covers, and the questions to ask, are fixed text. They aren't made up for you on the spot, so they don't change each time you ask.",
  },
  {
    icon: ListChecks,
    title: "It goes through the whole agreement",
    body: "You don't need to know what to ask. You get every clause it finds, every date in order, and one brief at the end.",
  },
];

/** From the public example, so what's shown here is what the product returned. */
const HERO_CLAUSE = exampleClause("release_of_claims");
const HERO_EXPLAINER = explainerFor(HERO_CLAUSE.clauseType);

export default function Home() {
  return (
    <div className="bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />

      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden border-b border-border/60">
        <TopoBackdrop />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Got a severance agreement? Know what to ask before you sign.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              NovaPivots goes through it clause by clause, shows you its exact words, and gives you questions for HR or a lawyer.
              Every date and two clauses are free.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
              <Button asChild size="lg">
                <TrackedLink href={AGREEMENT_START_HREF} location="hero-agreement">
                  See what my agreement says <ArrowRight aria-hidden />
                </TrackedLink>
              </Button>
              <TrackedLink href="/plan" location="hero" className="text-sm font-medium text-primary underline-offset-2 hover:underline">
                No agreement yet? Build a free deadline plan
              </TrackedLink>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Needs a free account, no card. Your file is stored encrypted, and you can delete it any time.
            </p>
          </div>

          <figure className="rounded-2xl border border-border bg-card p-5 shadow-raised sm:p-6">
            <figcaption className="flex items-center justify-between">
              <span className="font-display text-base font-semibold text-foreground">{HERO_CLAUSE.title}</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Example</span>
            </figcaption>
            <p className="mt-0.5 text-xs text-muted-foreground">Section 4, page {HERO_CLAUSE.page}</p>
            <blockquote className="mt-4 border-l-2 border-primary/50 pl-3 text-[15px] leading-relaxed text-foreground">
              &ldquo;{HERO_CLAUSE.quote}&rdquo;
            </blockquote>
            <p className="mt-5 text-xs font-medium text-muted-foreground">What this kind of clause generally covers</p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">{HERO_EXPLAINER.covers}</p>
            <p className="mt-5 text-xs font-medium text-muted-foreground">Questions you may want to ask a lawyer</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-foreground">
              {HERO_EXPLAINER.questions.slice(0, 2).map((q) => <li key={q}>{q}</li>)}
            </ul>
          </figure>
        </div>
      </section>

      {/* ─── Sound familiar ─── */}
      <section className="bg-band text-band-foreground">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            You have a document to sign, and a date to sign it by.
          </h2>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "I don't understand half of my severance agreement.",
              "What am I giving up if I sign?",
              "How long do I have to decide?",
              "What happens to my stock options?",
              "When does my health insurance actually end?",
              "What do I even ask a lawyer?",
            ].map((q) => (
              <li key={q} className="rounded-xl border border-band-foreground/15 bg-band-foreground/5 px-5 py-4 text-[15px] leading-relaxed">
                &ldquo;{q}&rdquo;
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── How it works ─── */}
      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24">
        <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          From pages of legal wording to a list of questions
        </h2>
        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <span aria-hidden="true" className="absolute left-6 right-6 top-6 hidden border-t-2 border-dotted border-input md:block" />
          {STEPS.map((step, i) => (
            <li key={step.n} className="relative">
              <span
                className={`relative z-10 flex size-12 items-center justify-center rounded-full font-mono text-sm font-medium ring-8 ring-background ${
                  i === STEPS.length - 1 ? "bg-signal text-signal-foreground" : "bg-primary text-primary-foreground"
                }`}
              >
                {step.n}
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ─── The example ─── */}
      <section id="example" className="scroll-mt-20 border-y border-border/60 bg-muted/50">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">See all of it before you sign up</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              We ran a made-up agreement through NovaPivots and published the whole result: {EXAMPLE_DATES.length} dates, {EXAMPLE_CLAUSES.length}{" "}
              clauses explained, and the finished brief for a lawyer.
            </p>
            <dl className="mt-6 space-y-3 text-[15px] leading-relaxed">
              <div>
                <dt className="inline font-medium text-foreground">Free with your own: </dt>
                <dd className="inline text-muted-foreground">every date in it, and two clauses explained.</dd>
              </div>
              <div>
                <dt className="inline font-medium text-foreground">With the ${PASS_PRICE_USD} pass: </dt>
                <dd className="inline text-muted-foreground">every clause, questions for a lawyer, and the brief.</dd>
              </div>
            </dl>
            <Button asChild size="lg" variant="outline" className="mt-8">
              <TrackedLink href={EXAMPLE_PATH} location="example-section">
                Read the full example <ArrowRight aria-hidden />
              </TrackedLink>
            </Button>
          </div>

          <figure className="rounded-2xl border border-border bg-card p-5 shadow-raised sm:p-6">
            <figcaption className="flex items-center justify-between">
              <span className="font-display text-base font-semibold text-foreground">Brief for a lawyer</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Example</span>
            </figcaption>
            <p className="mt-5 text-xs font-medium text-muted-foreground">Key dates</p>
            <ul className="mt-1.5 divide-y divide-border text-sm text-foreground">
              {EXAMPLE_DATES_IN_ORDER.filter((d) => d.date).map((d) => (
                <li key={d.label} className="flex justify-between gap-4 py-1.5">
                  <span>{d.label}</span>
                  <span className="shrink-0 text-muted-foreground">{longDate(d.date)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs font-medium text-muted-foreground">My questions</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-foreground">
              {EXAMPLE_QUESTIONS.map((q) => <li key={q}>{q}</li>)}
            </ul>
          </figure>
        </div>
      </section>

      {/* ─── Why not ChatGPT ─── */}
      <section id="why-not-chatgpt" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24">
        <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Why not just ask ChatGPT?</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          You can, and it&apos;s free. It&apos;s good at explaining what a term means. NovaPivots uses AI too, to find the clauses and dates.
          Here&apos;s what it does differently.
        </p>
        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {WHY_NOT_CHATGPT.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-xl border border-border bg-card p-6">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold text-foreground">{title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 flex max-w-3xl items-start gap-2.5 text-[15px] leading-relaxed text-muted-foreground">
          <Scale className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            Neither one replaces a lawyer. We don&apos;t tell you whether an offer is fair or whether to sign. AI can miss or misread things, so
            check against your original.
          </span>
        </p>
      </section>

      {/* ─── The free plan ─── */}
      <section id="plan" className="scroll-mt-20 border-t border-border/60">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">No agreement yet? Start with your deadlines.</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              Answer a few questions and see your unemployment, health coverage, stock and visa dates in order, with the source for every one.
              It&apos;s free and needs no account.
            </p>
            <Button asChild size="lg" variant="outline" className="mt-8">
              <TrackedLink href="/plan" location="plan-section">
                Build my plan, free <ArrowRight aria-hidden />
              </TrackedLink>
            </Button>
          </div>

          {/* Sample trail */}
          <figure className="relative rounded-2xl border border-border bg-card p-5 shadow-raised sm:p-6">
            <figcaption className="mb-5 flex items-center justify-between">
              <span className="font-display text-base font-semibold text-foreground">Your route</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Example</span>
            </figcaption>
            <ol className="relative space-y-4">
              <span aria-hidden="true" className="absolute bottom-5 left-5 top-5 border-l-2 border-dotted border-input" />
              {SAMPLE_TRAIL.map((step) => (
                <li key={step.title} className="relative flex items-center gap-4">
                  <WaypointDate
                    iso={step.iso}
                    size="sm"
                    tone={step.signal ? "signal" : "default"}
                    className="relative z-10 ring-4 ring-card"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{step.title}</p>
                    <p className="text-xs text-muted-foreground">{step.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </figure>
        </div>
      </section>

      <QuestionLinks />

      {/* ─── Founder ─── */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
        <figure>
          <blockquote className="font-display text-2xl font-medium leading-snug tracking-tight text-foreground sm:text-[28px]">
            &ldquo;{FOUNDER_STORY}&rdquo;
          </blockquote>
          <figcaption className="mt-6 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-secondary font-display font-semibold text-secondary-foreground">
              {FOUNDER_NAME[0]}
            </span>
            <span>
              <span className="block text-sm font-medium text-foreground">{FOUNDER_NAME}</span>
              <span className="block text-xs text-muted-foreground">Founder, NovaPivots</span>
            </span>
          </figcaption>
        </figure>
        </div>
      </section>

      {/* ─── Pricing ─── */}
      <section id="pricing" className="scroll-mt-20 border-t border-border/60 px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Go into the severance conversation prepared
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            See every date and two clauses for free. The Severance Pass explains the whole agreement and gives you the brief. One payment,
            never a subscription.
          </p>
        </div>
        <PricingPlans source="landing" />
      </section>

      {/* ─── Final CTA ─── */}
      <section className="relative overflow-hidden bg-band text-band-foreground">
        <TopoBackdrop className="text-band-foreground" />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-24">
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-5xl">Read it before you sign it.</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-band-foreground/80">
            Upload your agreement and see what it says, in its own words.
          </p>
          <Button asChild size="lg" className="mt-8 bg-signal text-signal-foreground hover:bg-signal/90">
            <TrackedLink href={AGREEMENT_START_HREF} location="bottom-agreement">
              See what my agreement says <ArrowRight aria-hidden />
            </TrackedLink>
          </Button>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-2">
            <LogoLockup size={24} />
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              NovaPivots gives general information, not legal or financial advice. © {new Date().getFullYear()} NovaPivots.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <Link href="/tools" className="hover:text-foreground">Guides and calculators</Link>
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="/trust" className="hover:text-foreground">About</Link>
            <Link href="/contact" className="hover:text-foreground">Contact</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <CookieChoicesButton />
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
            <Link href="/refunds" className="hover:text-foreground">Refunds</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
