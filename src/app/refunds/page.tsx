import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, Section } from "@/components/legal/LegalPage";
import { PASS_DAYS, PASS_PRICE_USD, REFUND_WINDOW_DAYS } from "@/lib/pricing";

export const metadata: Metadata = { title: "Refund policy", alternates: { canonical: "/refunds" } };

/**
 * Refund policy (report edge 4): window, full amount, original payment method and timing,
 * consistent with the terms. A reason is asked for only after the refund, and is optional.
 * "Guarantee" isn't used; every request inside the window is honored.
 */
export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund policy"
      updated="December 1, 2026"
      intro={
        <p>
          The Transition Pass is a one-time payment of ${PASS_PRICE_USD} (USD) for {PASS_DAYS} days of access. It is not a
          subscription: it never renews and we never charge your card again.
        </p>
      }
    >
      <Section title={`Full refund within ${REFUND_WINDOW_DAYS} days, in one click`}>
        <p>
          For {REFUND_WINDOW_DAYS} days after you buy the pass, you can refund the full ${PASS_PRICE_USD} yourself with the
          refund button on your <Link href="/profile">profile page</Link>. No questions asked, and no reason needed. Your pass
          ends when the refund is issued.
        </p>
        <p>
          The money goes back to the card or payment method you paid with. Banks usually show the credit in 5–10 business days.
        </p>
        <p>
          After a refund, we delete the agreement files you uploaded within 7 days, or right away if you delete them yourself.
          We may ask why you asked for a refund after it&apos;s done; answering is optional.
        </p>
      </Section>

      <Section title={`After ${REFUND_WINDOW_DAYS} days`}>
        <p>
          We don&apos;t usually refund after {REFUND_WINDOW_DAYS} days. If something went wrong on our side, such as the
          features being unavailable for a long stretch, contact us and we&apos;ll make it right.
        </p>
      </Section>

      <Section title="Questions">
        <p>If the refund button doesn&apos;t work for you, tell us the email address on your account.</p>
        <ContactLine />
      </Section>
    </LegalPage>
  );
}
