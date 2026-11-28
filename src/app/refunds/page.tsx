import type { Metadata } from "next";
import { ContactLine, LegalPage, Section } from "@/components/legal/LegalPage";
import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";

export const metadata: Metadata = { title: "Refund policy" };

/** Refund window for the Transition Pass. Keep in sync with the terms page. */
const REFUND_WINDOW_DAYS = 14;

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund policy"
      updated="November 27, 2026"
      intro={
        <p>
          The Transition Pass is a one-time payment of ${PASS_PRICE_USD} for {PASS_DAYS} days of access. It is not a
          subscription: it never renews and we never charge your card again.
        </p>
      }
    >
      <Section title={`Full refund within ${REFUND_WINDOW_DAYS} days`}>
        <p>
          If the pass isn&apos;t right for you, ask for a refund within {REFUND_WINDOW_DAYS} days of buying it and
          we&apos;ll refund the full amount. You don&apos;t need to give a reason. Your pass ends when the refund is issued.
        </p>
        <p>Refunds go back to the card you paid with and usually appear within 5 to 10 business days, depending on your bank.</p>
      </Section>

      <Section title="After 14 days">
        <p>
          We don&apos;t usually refund after {REFUND_WINDOW_DAYS} days. If something went wrong on our side, such as the
          features being unavailable for a long stretch, contact us and we&apos;ll make it right.
        </p>
      </Section>

      <Section title="How to ask">
        <p>Tell us the email address on your account.</p>
        <ContactLine />
      </Section>
    </LegalPage>
  );
}
