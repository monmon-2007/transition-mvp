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
import { WaypointDate } from "@/components/deadlines/WaypointDate";
import { Button } from "@/components/ui/button";
import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";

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
      description: `Transition Pass: one-time payment for ${PASS_DAYS} days of severance help, AI resume tools and offer negotiation; no subscription`,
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
              Laid off? Here&apos;s your route through the next 30 days.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              Severance, COBRA, unemployment, equity and visa dates, worked out from your own paperwork and put in
              order, with the source for every one.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <TrackedLink href="/plan" location="hero">
                  Build my plan, free <ArrowRight aria-hidden />
                </TrackedLink>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link href="#how-it-works">See how it works</Link>
              </Button>
            </div>
            <p className="mt-5 font-mono text-xs text-muted-foreground">No credit card · About 5 minutes · Private by default</p>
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
            &ldquo;I was laid off as a senior software engineer. The first week was severance documents I didn&apos;t
            understand and COBRA deadlines I almost missed. What helped was structure: what to do first, what could
            wait, and what I was about to miss. I built NovaPivots so nobody has to work that out alone.&rdquo;
          </blockquote>
          <figcaption className="mt-6 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-secondary font-display font-semibold text-secondary-foreground">
              M
            </span>
            <span>
              <span className="block text-sm font-medium text-foreground">Mina</span>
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
            Pay once, for the weeks that matter
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Your deadline plan is free. The Transition Pass is a one-time payment, never a subscription.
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
            <Link href="/contact" className="hover:text-foreground">Contact</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
            <Link href="/refunds" className="hover:text-foreground">Refunds</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
