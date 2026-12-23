import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage, Section } from "@/components/legal/LegalPage";
import { FOUNDER_NAME, FOUNDER_STORY } from "@/lib/founder";
import { BUY_BUTTON_NOTE, PRICE_STRING, RECEIPT_NOTE } from "@/lib/pricing";
import {
  NOT_A_SUBSTITUTE, TRANSPARENCY_NOT_COVERED, TRANSPARENCY_SEND,
} from "@/lib/severance/copy";
import { BACKEND_THIRD_PARTIES, frontendThirdParties } from "@/lib/severance/thirdParties";

export const metadata: Metadata = { title: "Who runs NovaPivots", alternates: { canonical: "/trust" } };
export const dynamic = "force-dynamic";

/**
 * Trust page (report edge 4): who runs NovaPivots and where, two or more ways to reach us, how
 * data is handled, the AI notice, the refund policy and "not a law firm". Operator details
 * come from OPERATOR_NAME, OPERATOR_LOCATION and POSTAL_ADDRESS (founder action).
 */
export default function TrustPage() {
  const operator = process.env.OPERATOR_NAME;
  const location = process.env.OPERATOR_LOCATION;
  const postal = process.env.POSTAL_ADDRESS;
  const privacyEmail = process.env.PRIVACY_EMAIL || "privacy@novapivots.com";
  const parties = [...BACKEND_THIRD_PARTIES, ...frontendThirdParties()];

  return (
    <LegalPage
      title="Who runs NovaPivots"
      updated="December 23, 2026"
      intro={
        <p>
          NovaPivots helps people going through a layoff keep track of their deadlines and understand their own
          agreement. It is not a law firm and doesn&apos;t give legal advice. {NOT_A_SUBSTITUTE}
        </p>
      }
    >
      <Section title="Who we are">
        {operator ? (
          <p>NovaPivots is run by {operator}{location ? `, based in ${location}` : ""}.</p>
        ) : (
          <p>NovaPivots was founded and built by {FOUNDER_NAME}{location ? `, based in ${location}` : ""}.</p>
        )}
        <blockquote className="border-l-2 border-primary/50 pl-4 text-foreground">
          <p>&ldquo;{FOUNDER_STORY}&rdquo;</p>
          <footer className="mt-1.5 text-sm text-muted-foreground">{FOUNDER_NAME}, founder</footer>
        </blockquote>
        {postal && <p>Mailing address: {postal}</p>}
      </Section>

      <Section title="How to reach us">
        <ul>
          <li>Email: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
          <li>Privacy requests, including deletion without an account: <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a>. We answer within 45 days.</li>
          <li>The <Link href="/contact">contact form</Link></li>
        </ul>
      </Section>

      <Section title="How we handle your data">
        <ul>
          <li>The free deadline plan is calculated in your browser. We don&apos;t receive your dates unless you ask for email reminders.</li>
          <li>Agreements you upload are stored encrypted. {TRANSPARENCY_SEND} {TRANSPARENCY_NOT_COVERED}</li>
          <li>Without a pass, we delete an uploaded file after 7 days and what we pulled from it after 30 days; with a pass, 30 days after the pass ends. You can delete any of it sooner.</li>
          <li>You can download everything we hold about you, or delete it all, from your profile&apos;s &ldquo;Your controls&rdquo; section.</li>
          <li>We never sell your information. See the <Link href="/privacy">privacy policy</Link> and the <Link href="/privacy/health-data">consumer health data policy</Link>.</li>
        </ul>
      </Section>

      <Section title="Companies that process data for us">
        <ul>
          {parties.map((p) => (
            <li key={p.name}><strong>{p.name}</strong>: {p.purpose} <a href={p.contact} target="_blank" rel="noopener noreferrer">Their privacy policy</a></li>
          ))}
        </ul>
      </Section>

      <Section title="AI">
        <p>
          The agreement features use AI to find dates and clauses and quote your agreement&apos;s own words. Every quote is
          checked against your document&apos;s text before we show it. Explanations of what a kind of clause generally covers
          are written in advance, not generated for you. AI can miss or misread things, so check against your original.
        </p>
      </Section>

      <Section title="Price and refunds">
        <p>{PRICE_STRING}.</p>
        <p>{BUY_BUTTON_NOTE} {RECEIPT_NOTE} <Link href="/refunds">Refund policy</Link></p>
      </Section>
    </LegalPage>
  );
}
