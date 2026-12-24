'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { analytics } from '@/lib/analytics';
import { LAWYER_ANCHOR, PASS_DAYS, PASS_PRICE_USD, REFUND_WINDOW_DAYS } from '@/lib/pricing';
import PricingPlans from '@/components/pricing/PricingPlans';
import Testimonials from '@/components/pricing/Testimonials';
import { Alert, AlertDescription } from '@/components/ui/alert';

const FAQ = [
  {
    q: 'Is this a subscription?',
    a: `No. The Severance Pass is a single $${PASS_PRICE_USD} payment for ${PASS_DAYS} days of access. It never renews and we never charge your card again.`,
  },
  {
    q: 'What if it isn’t right for me?',
    a: `For ${REFUND_WINDOW_DAYS} days after you buy, you can refund the full amount with one click on your profile page. No questions asked. The money goes back to the card you paid with; banks usually show it in 5–10 business days.`,
  },
  {
    q: 'What stays free?',
    a: 'Your deadline plan, the money calculators and a free preview of your own agreement: every date it contains and two clauses explained in full. The job-search tools are free too, with up to 10 AI resume and cover-letter drafts a month.',
  },
  {
    q: 'Is this legal advice?',
    a: 'No. NovaPivots is not a law firm. We quote your agreement, explain what each kind of clause generally covers, and give you questions to ask. A lawyer can tell you what it means for you; the brief helps you use that time well.',
  },
  {
    q: 'What happens to my data?',
    a: 'We never sell it. You can download everything we hold about you, or delete it all, from your profile at any time.',
  },
];

/** Kept apart, in its own Suspense, so reading the query doesn't stop the page text being pre-rendered. */
function CancelledNotice() {
  const searchParams = useSearchParams();
  const cancelled = searchParams.get('checkout') === 'cancelled' || searchParams.get('subscription') === 'cancelled';
  if (!cancelled) return null;
  return (
    <Alert variant="warning" className="mx-auto mb-8 max-w-3xl">
      <AlertDescription>Checkout was cancelled and you weren&apos;t charged. You can try again anytime.</AlertDescription>
    </Alert>
  );
}

export default function PricingPage() {
  useEffect(() => {
    analytics.pricingPageViewed();
  }, []);

  return (
    <main className="bg-background px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={null}>
          <CancelledNotice />
        </Suspense>

        <header className="mx-auto mb-12 max-w-2xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Go into the severance conversation prepared
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Every date in your agreement and two clauses are free. The Severance Pass explains all of it, clause by clause, and gives you questions and a
            brief to take to a lawyer. One payment for {PASS_DAYS} days, no subscription.
          </p>
        </header>

        <PricingPlans source="pricing" />

        <p className="mx-auto mt-10 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
          {LAWYER_ANCHOR}{' '}
          <Link href="/trust" className="underline hover:text-foreground">How we work</Link>
        </p>

        <Testimonials className="mt-20" />

        <section aria-labelledby="faq-heading" className="mx-auto mt-20 max-w-3xl">
          <h2 id="faq-heading" className="mb-8 text-center text-2xl font-semibold text-foreground">
            Questions
          </h2>
          <dl className="divide-y divide-border">
            {FAQ.map(({ q, a }) => (
              <div key={q} className="py-5">
                <dt className="font-medium text-foreground">{q}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
