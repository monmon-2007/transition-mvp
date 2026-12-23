import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, Section } from "@/components/legal/LegalPage";
import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";

export const metadata: Metadata = { title: "Terms of use", alternates: { canonical: "/terms" } };

// Plain-language terms. Have an employment or consumer lawyer review these (and the
// limitation-of-liability wording in particular) before the public launch.
export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      updated="November 27, 2026"
      intro={<p>By using NovaPivots you agree to these terms. They&apos;re written to be read, so please read them.</p>}
    >
      <Section title="What NovaPivots is, and isn't">
        <p>
          NovaPivots is an information and organization tool for people going through a layoff. It works out
          deadlines from fixed rules and the details you give it, explains what common severance terms generally mean,
          and helps with your job search.
        </p>
        <p>
          <strong>It is not a law firm, and it doesn&apos;t give legal, tax, financial, insurance or immigration advice.</strong>{" "}
          Nothing it shows creates a lawyer-client or advisor relationship. It doesn&apos;t tell you whether to sign an
          agreement or whether a term is fair or enforceable. For decisions like that, talk to a qualified
          professional.
        </p>
      </Section>

      <Section title="Deadlines and calculations">
        <p>
          Deadlines are general rules applied to the dates you enter or that we extract from your documents. Your
          agreement, plan, state or visa may set different dates, rules can change, and information can be entered or
          read incorrectly. Each deadline shows how it was worked out and what to check. Always confirm important dates
          against your own documents, your plan administrator, or a professional, and go by your documents where they
          differ. Financial figures are estimates, not financial advice.
        </p>
      </Section>

      <Section title="AI-generated content">
        <p>
          Some features use AI (Anthropic&apos;s Claude) to read documents and draft text such as resumes, cover letters
          and emails. AI can be wrong, miss things, or misread a document. You&apos;re responsible for checking anything AI
          produces before you rely on it or send it, and for making sure anything you submit to an employer is true.
        </p>
      </Section>

      <Section title="The Transition Pass">
        <p>
          The Transition Pass is a one-time payment of ${PASS_PRICE_USD} that unlocks paid features for {PASS_DAYS} days
          from purchase. It does not renew and we will not charge you again. Buying another pass adds {PASS_DAYS} days.
          Payments are processed by Stripe. Refunds are covered by our <Link href="/refunds">refund policy</Link>.
        </p>
      </Section>

      <Section title="Your account">
        <p>
          Keep your sign-in details to yourself and tell us if you think someone else has used your account. You&apos;re
          responsible for the accuracy of what you enter. You can ask us to delete your account at any time; see our{" "}
          <Link href="/privacy">privacy policy</Link>.
        </p>
      </Section>

      <Section title="Acceptable use">
        <p>
          Use NovaPivots only for your own lawful purposes. Don&apos;t upload documents you aren&apos;t entitled to share,
          use it to deceive employers, try to break or overload the service, or access other people&apos;s data.
          We may suspend accounts that do.
        </p>
      </Section>

      <Section title="Disclaimers and limits">
        <p>
          We work to keep NovaPivots accurate and available, but it&apos;s provided &ldquo;as is&rdquo;, without
          guarantees that it will be error-free, uninterrupted, or produce any particular result, such as a job or a
          better severance package. To the extent the law allows, we aren&apos;t liable for indirect or consequential
          losses, and our total liability to you is limited to the amount you paid us in the 12 months before the claim.
          Nothing in these terms limits rights you have that can&apos;t be limited by law.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          We may update these terms as the product changes. We&apos;ll update the date at the top, and tell you by email
          about changes that materially affect you before they take effect.
        </p>
      </Section>

      <Section title="Contact">
        <ContactLine />
      </Section>
    </LegalPage>
  );
}
