import type { Metadata } from "next";
import Link from "next/link";
import { CookieChoicesButton } from "@/components/CookieChoicesButton";
import { ContactLine, LegalPage, Section } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="December 24, 2026"
      intro={
        <p>
          NovaPivots helps people after a layoff. To do that it handles sensitive information about your job, money,
          health coverage and, if you tell us, your visa. This page explains what we collect, why, who it goes to, and
          how to get it deleted. We don&apos;t sell your data, and we don&apos;t use it for advertising.
        </p>
      }
    >
      <Section title="What we collect">
        <ul>
          <li><strong>Account details:</strong> your name, email address and a password, which we store only as a one-way hash. If you sign in with Google, we receive your name, email address and profile picture.</li>
          <li><strong>Your layoff details:</strong> what you enter or upload about your job and separation, such as employer, job title, dates, severance terms, bonus and equity, benefits, monthly expenses and savings, and work-visa status.</li>
          <li><strong>Health coverage information:</strong> whether you have health coverage, when it ends, COBRA terms and HSA or FSA accounts. This counts as consumer health data in some states; see our <Link href="/privacy/health-data">consumer health data policy</Link>.</li>
          <li><strong>Documents you upload:</strong> severance agreements, termination letters and resumes. See &ldquo;Documents and AI&rdquo; below for how these are handled.</li>
          <li><strong>Resumes and job-search content</strong> you create or save.</li>
          <li><strong>Payments:</strong> if you buy the Severance Pass, Stripe processes the payment. We receive a customer ID and whether the payment succeeded. We never see or store your card number.</li>
          <li><strong>Usage and technical data:</strong> error reports, and which pages and main features are used. See &ldquo;Cookies and visit counts&rdquo; below.</li>
        </ul>
      </Section>

      <Section title="How we use it">
        <ul>
          <li>To build and show your deadline plan, calculators and action plan.</li>
          <li>To provide the Severance Pass features you ask for, such as explaining your agreement.</li>
          <li>To run your account: signing in, verification and password-reset emails, receipts and support.</li>
          <li>To keep the service working and secure, and to understand how it&apos;s used so we can improve it.</li>
        </ul>
        <p>We don&apos;t sell or rent your personal data, share it for advertising, or use it to make decisions about you such as credit, insurance or employment.</p>
      </Section>

      <Section title="Documents and AI">
        <p>
          When you upload a document, we send the file or its text to Anthropic&apos;s Claude API to pull out dates and
          terms, and we keep the extracted details in your account.
        </p>
        <p>
          If you upload an agreement for the agreement preview, we also store the file, encrypted, and delete it on the
          schedule under &ldquo;How long we keep it&rdquo; below. We don&apos;t keep other uploaded files, such as
          resumes and termination letters, after they&apos;re processed.
        </p>
        <p>
          Anthropic processes this content on our behalf. Under its commercial terms it doesn&apos;t use API content to
          train its models, and it may keep content for a limited time for safety and abuse monitoring. Please
          leave out information the feature doesn&apos;t need, such as Social Security or bank account numbers.
        </p>
      </Section>

      <Section title="Who we share it with">
        <p>Only with the service providers that run NovaPivots for us, each for that purpose alone:</p>
        <ul>
          <li><strong>Hosting and database</strong> providers that store and serve the app and your account data.</li>
          <li><strong>Anthropic</strong>, for the AI features described above.</li>
          <li><strong>Stripe</strong>, for payments.</li>
          <li><strong>HealthCare.gov (the Centers for Medicare &amp; Medicaid Services)</strong>, when you use the health coverage comparison: we send your ZIP code, the ages in your household, expected income and tobacco use to get plan prices and tax-credit estimates. We don&apos;t save these answers.</li>
          <li><strong>Our email provider</strong>, to send you account and receipt emails, a few follow-ups after you sign up, and deadline reminders if you turn them on.</li>
          <li><strong>Sentry</strong>, for error reports, and <strong>PostHog</strong> and <strong>Vercel</strong>, to count visits and see how the site is used.</li>
        </ul>
        <p>We may also disclose information if the law requires it, or to protect people&apos;s safety.</p>
      </Section>

      <Section title="Cookies and visit counts">
        <p>
          We use cookies that are needed to keep you signed in. We don&apos;t use advertising cookies or track you
          across other websites.
        </p>
        <p>
          <strong>Visit counts, for everyone:</strong> we count visits without cookies, and store nothing on your device
          to do it. We see which pages are opened, main steps such as starting a plan or signing up, the site you came
          from, your approximate location, and your browser and device type. We don&apos;t include your name, your email
          address or your answers. To tell visitors apart, PostHog and Vercel turn technical details such as your IP
          address and browser type into a code that lasts about a day. This happens whether you accept or decline
          analytics cookies.
        </p>
        <p>
          <strong>Analytics cookies, only if you choose &ldquo;Accept&rdquo;:</strong> PostHog also stores a random ID on
          your device for up to a year, so we can see repeat visits, and records your IP address and which buttons and
          links you click on our public pages.
        </p>
        <p>
          You can change your choice at any time: <CookieChoicesButton className="font-medium text-primary underline" />.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep your account data while your account is open. When you ask us to delete your account, we delete
          your data from our systems within 30 days, except records we must keep by law, such as payment records.
        </p>
        <p>Agreements uploaded for the agreement preview have their own schedule, and you can delete them sooner at any time:</p>
        <ul>
          <li><strong>Without a pass:</strong> we delete the file 7 days after you upload it, and what we pulled from it after 30 days.</li>
          <li><strong>With a pass:</strong> we delete both 30 days after the pass ends.</li>
          <li><strong>After a refund:</strong> we delete the file within 7 days. We delete what we pulled from it 30 days after you uploaded it or 7 days after the refund, whichever is later.</li>
        </ul>
        <p>Other uploaded files aren&apos;t kept after they&apos;re processed.</p>
      </Section>

      <Section title="Security">
        <p>
          Data travels over encrypted connections, passwords are hashed, and access to production systems is limited.
          No system is perfectly secure. If a breach affects your information, we&apos;ll tell you and any authorities
          the law requires, without unreasonable delay.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <ul>
          <li>Edit most of your details at any time in the app.</li>
          <li>Ask for a copy of your data, or ask us to correct or delete it.</li>
          <li>Withdraw consent for analytics cookies or for health data processing at any time.</li>
        </ul>
        <p>
          Depending on where you live, you may have additional rights under state privacy laws. We&apos;ll answer
          requests within 30 days, and we won&apos;t treat you differently for making one.
        </p>
        <ContactLine />
      </Section>

      <Section title="Children">
        <p>NovaPivots is for adults. We don&apos;t knowingly collect information from anyone under 18.</p>
      </Section>

      <Section title="Changes">
        <p>
          If we change this policy, we&apos;ll update the date at the top. If a change materially affects how we use
          information you&apos;ve already given us, we&apos;ll tell you by email before it takes effect.
        </p>
      </Section>
    </LegalPage>
  );
}
