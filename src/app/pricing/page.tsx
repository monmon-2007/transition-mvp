'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { analytics } from '@/lib/analytics';
import { PASS_DAYS, PASS_PRICE_USD } from '@/lib/pricing';
import PricingPlans from '@/components/pricing/PricingPlans';
import { Alert, AlertDescription } from '@/components/ui/alert';

const FAQ = [
  {
    q: 'Is this a subscription?',
    a: `No. The Transition Pass is a single $${PASS_PRICE_USD} payment for ${PASS_DAYS} days of access. It never renews and we never charge your card again. If you need more time, you can buy another pass and it adds ${PASS_DAYS} days.`,
  },
  {
    q: 'What stays free?',
    a: 'Your deadline plan, the runway, unemployment and COBRA-vs-Marketplace calculators, and your action plan are free, with no time limit.',
  },
  {
    q: 'Is the severance explainer legal advice?',
    a: 'No. We explain what the terms in your agreement generally mean, pull out the deadlines, and give you questions to ask. Whether to sign is a decision to make with an employment lawyer if you want one; many offer flat-fee severance reviews.',
  },
  {
    q: 'I already have a monthly plan. What happens to it?',
    a: 'Nothing changes. Your plan keeps working until you cancel it from your billing page, and it already includes everything in the pass.',
  },
  {
    q: 'What happens to my data?',
    a: 'We never sell your information. To delete your account and data, email us from the contact page.',
  },
];

export default function PricingPage() {
  const searchParams = useSearchParams();
  const cancelled = searchParams.get('checkout') === 'cancelled' || searchParams.get('subscription') === 'cancelled';

  useEffect(() => {
    analytics.pricingPageViewed();
  }, []);

  return (
    <main className="bg-background px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-5xl">
        {cancelled && (
          <Alert variant="warning" className="mx-auto mb-8 max-w-3xl">
            <AlertDescription>Checkout was cancelled and you weren&apos;t charged. You can try again anytime.</AlertDescription>
          </Alert>
        )}

        <header className="mx-auto mb-12 max-w-2xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Pay once, for the weeks that matter
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Your deadline plan is free. The Transition Pass adds severance and job-search help for {PASS_DAYS} days, with no subscription.
          </p>
        </header>

        <PricingPlans source="pricing" />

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
