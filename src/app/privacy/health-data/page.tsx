import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, Section } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Consumer health data policy", alternates: { canonical: "/privacy/health-data" } };

/**
 * Required by Washington's My Health My Data Act (and similar laws in other states)
 * for any service that collects "consumer health data", which here includes health
 * coverage status and dates.
 */
export default function HealthDataPolicyPage() {
  return (
    <LegalPage
      title="Consumer health data policy"
      updated="November 27, 2026"
      intro={
        <p>
          Some of what you tell NovaPivots about your health coverage counts as &ldquo;consumer health data&rdquo; under
          laws such as Washington&apos;s My Health My Data Act. This policy explains how we handle it. It adds to our{" "}
          <Link href="/privacy" className="font-medium text-primary underline">privacy policy</Link>.
        </p>
      }
    >
      <Section title="What health data we collect">
        <ul>
          <li>Whether you have health coverage through your employer, and when it ends.</li>
          <li>COBRA details, such as whether your employer pays part of the premium.</li>
          <li>Whether you have an HSA or a health FSA.</li>
          <li>Any of the above that appears in a document you upload.</li>
        </ul>
        <p>We don&apos;t ask about medical conditions, treatment or diagnoses, and you shouldn&apos;t enter them.</p>
      </Section>

      <Section title="Where it comes from">
        <p>Only from you: what you type in, and documents you choose to upload.</p>
      </Section>

      <Section title="Why we collect it">
        <p>
          To work out your health coverage deadlines (the COBRA election window, the Marketplace special enrollment
          period and FSA claim deadlines), and to show health costs in your runway and coverage comparison.
          We don&apos;t use it for anything else.
        </p>
      </Section>

      <Section title="Consent">
        <p>
          We ask for your consent before saving health coverage details, and you can use the rest of NovaPivots
          without giving it. You can withdraw consent at any time; we&apos;ll then delete the health data we hold and
          stop collecting it.
        </p>
      </Section>

      <Section title="Who we share it with">
        <p>
          Only the service providers that process it for us: our hosting and database providers, and, if the data is
          in a document you upload, Anthropic, which extracts it on our behalf. We never sell consumer health data
          and never share it for advertising.
        </p>
      </Section>

      <Section title="Your rights">
        <ul>
          <li>Find out whether we hold your consumer health data, and get a list of who we&apos;ve shared it with.</li>
          <li>Withdraw your consent.</li>
          <li>Have your consumer health data deleted.</li>
        </ul>
        <p>
          We&apos;ll respond within 45 days. If we turn down a request, you can appeal by replying to our answer, and
          if you&apos;re still not satisfied you can contact your state attorney general.
        </p>
        <ContactLine />
      </Section>
    </LegalPage>
  );
}
