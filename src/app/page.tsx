import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarClock,
  FileText,
  HeartPulse,
  Plane,
  ScrollText,
  TrendingUp,
  Wallet,
} from "lucide-react";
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
import { CLAUSE_LIBRARY } from "@/lib/severance/clauseLibrary";
import { AGREEMENT_START_HREF } from "@/lib/severance/startLink";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "NovaPivots",
  url: "https://www.novapivots.com",
  description:
    "NovaPivots turns a layoff into a clear route: every severance, COBRA, unemployment, equity and visa deadline worked out from your own paperwork, plus plain-language severance explanations and job-search help.",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: [
    { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Free deadline plan and calculators" },
    {
      "@type": "Offer",
      price: String(PASS_PRICE_USD),
      priceCurrency: "USD",
      description: `Transition Pass: one-time payment for ${PASS_DAYS} days: every clause in your agreement explained, questions for a lawyer, a printable brief and AI resume tools; no subscription`,
    },
  ],
  featureList: [
    "Deadline plan for severance, COBRA, unemployment, equity and visas",
    "Plain-language severance clause explanations",
    "Financial runway and COBRA-vs-Marketplace calculators",
    "AI resume tailoring and cover letters",
    "Offer comparison and negotiation help",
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
    title: "Tell us what happened",
    body: "Answer a few questions or upload your severance agreement. We pull out the dates and terms for you.",
  },
  {
    n: "02",
    title: "See every date, in order",
    body: "Severance, health coverage, unemployment, equity, visa. Each date shows how it was worked out and where the rule comes from.",
  },
  {
    n: "03",
    title: "Walk the route",
    body: "A short plan for this week, the money math for the months ahead, and help for the job search when you're ready.",
  },
];

const FEATURES = [
  { icon: CalendarClock, title: "Your deadline plan", body: "Every date that can cost you money if you miss it, worked out from fixed rules, not guesses." },
  { icon: ScrollText, title: "Severance, in plain language", body: "What each clause in your agreement means, and the questions to take to HR or a lawyer." },
  { icon: HeartPulse, title: "Health coverage", body: "COBRA or a Marketplace plan: both deadlines, side by side, before either one passes." },
  { icon: Wallet, title: "Your runway", body: "How long your savings, severance and unemployment last, month by month." },
  { icon: FileText, title: "Resume and cover letters", body: "Tailor your resume to each role and draft cover letters, without starting from scratch." },
  { icon: BriefcaseBusiness, title: "When an offer comes", body: "Compare offers on total value and plan how to ask for more." },
];

const FOR_YOU_IF = [
  { icon: BriefcaseBusiness, label: "You were laid off from a tech or corporate job" },
  { icon: ScrollText, label: "You have a severance agreement to read" },
  { icon: TrendingUp, label: "You have stock options or RSUs" },
  { icon: Plane, label: "You're on a work visa" },
];

/** The general explanation shown in the app for this kind of clause; the quote is made up. */
const SAMPLE_CLAUSE = CLAUSE_LIBRARY.release_of_claims;

export default function Home() {
  return (
    <div className="bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />

      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden border-b border-border/60">
        <TopoBackdrop />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="mb-5 font-mono text-xs uppercase tracking-[0.16em] text-signal-text">
              The first 30 days after a layoff
            </p>
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
              Laid off? Know your deadlines, and what you&apos;re signing.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              See your severance, COBRA, unemployment, stock and visa dates in order, with the source for every one. Then
              read your severance agreement in plain language before you decide.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <TrackedLink href="/plan" location="hero">
                  Build my plan, free <ArrowRight aria-hidden />
                </TrackedLink>
              </Button>
              <Button asChild size="lg" variant="outline">
                <TrackedLink href={AGREEMENT_START_HREF} location="hero-agreement">
                  See what my agreement says
                </TrackedLink>
              </Button>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              No credit card. The plan needs no account; the agreement preview needs a free one.
            </p>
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

      {/* ─── Sound familiar ─── */}
      <section className="bg-band text-band-foreground">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            The first week is a blur. The deadlines don&apos;t wait.
          </h2>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "I don't know what to do first.",
              "I don't understand half of my severance agreement.",
              "When does my health insurance actually end?",
              "How long will my savings last?",
              "Do I lose my stock options?",
              "What happens to my visa?",
            ].map((q) => (
              <li key={q} className="rounded-xl border border-band-foreground/15 bg-band-foreground/5 px-5 py-4 text-[15px] leading-relaxed">
                &ldquo;{q}&rdquo;
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── How it works ─── */}
      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-signal-text">How it works</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          From a pile of paperwork to a route you can follow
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

      {/* ─── Your agreement ─── */}
      <section id="agreement" className="scroll-mt-20 border-t border-border/60">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-signal-text">Your severance agreement</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Have a severance agreement? See what it says.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              Upload it, and we pull out what you&apos;re paid, what you give up and every date, quoting its own words. We
              don&apos;t tell you whether to sign. You&apos;ll know what it says and what to ask.
            </p>
            <dl className="mt-6 space-y-3 text-[15px] leading-relaxed">
              <div>
                <dt className="inline font-medium text-foreground">Free: </dt>
                <dd className="inline text-muted-foreground">every date in it, and two clauses explained.</dd>
              </div>
              <div>
                <dt className="inline font-medium text-foreground">With the ${PASS_PRICE_USD} pass: </dt>
                <dd className="inline text-muted-foreground">
                  every clause explained, questions for a lawyer, and a brief to bring with you.
                </dd>
              </div>
            </dl>
            <Button asChild size="lg" className="mt-8">
              <TrackedLink href={AGREEMENT_START_HREF} location="agreement-section">
                See what my agreement says <ArrowRight aria-hidden />
              </TrackedLink>
            </Button>
            <p className="mt-4 text-sm text-muted-foreground">
              Needs a free account. Your file is stored encrypted, and you can delete it any time.{" "}
              <Link href="/trust" className="underline hover:text-foreground">Who runs NovaPivots</Link>
            </p>
          </div>

          <figure className="rounded-2xl border border-border bg-card p-5 shadow-raised sm:p-6">
            <figcaption className="flex items-center justify-between">
              <span className="font-display text-base font-semibold text-foreground">{SAMPLE_CLAUSE.title}</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Example</span>
            </figcaption>
            <p className="mt-0.5 text-xs text-muted-foreground">Section 4, page 2</p>
            <blockquote className="mt-4 border-l-2 border-primary/50 pl-3 text-[15px] leading-relaxed text-foreground">
              &ldquo;Employee releases the Company from any and all claims arising out of Employee&apos;s employment or its
              termination.&rdquo;
            </blockquote>
            <p className="mt-5 text-xs font-medium text-muted-foreground">What this kind of clause generally covers</p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">{SAMPLE_CLAUSE.covers}</p>
            <p className="mt-5 text-xs font-medium text-muted-foreground">Questions you may want to ask a lawyer</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-foreground">
              {SAMPLE_CLAUSE.questions.slice(0, 2).map((q) => <li key={q}>{q}</li>)}
            </ul>
          </figure>
        </div>
      </section>

      {/* ─── What you get ─── */}
      <section className="border-y border-border/60 bg-muted/50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Everything that matters, nothing that doesn&apos;t
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-xl border border-border bg-card p-6">
                <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-foreground">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Founder ─── */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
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
      </section>

      {/* ─── For you if ─── */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">NovaPivots is for you if</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FOR_YOU_IF.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-4 text-sm text-foreground">
              <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </section>

      <QuestionLinks />

      {/* ─── Pricing ─── */}
      <section id="pricing" className="scroll-mt-20 border-t border-border/60 px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-signal-text">Pricing</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Go into the severance conversation prepared
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Your deadlines are free. The Transition Pass explains your whole agreement and gives you questions to ask. One
            payment, never a subscription.
          </p>
        </div>
        <PricingPlans source="landing" />
      </section>

      {/* ─── Final CTA ─── */}
      <section className="relative overflow-hidden bg-band text-band-foreground">
        <TopoBackdrop className="text-band-foreground" />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-24">
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
            Start with the first date that matters.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-band-foreground/80">
            Five minutes now saves you from the deadline you didn&apos;t know about.
          </p>
          <Button asChild size="lg" className="mt-8 bg-signal text-signal-foreground hover:bg-signal/90">
            <TrackedLink href="/plan" location="bottom">
              Build my plan, free <ArrowRight aria-hidden />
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
