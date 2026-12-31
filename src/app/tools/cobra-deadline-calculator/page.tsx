import type { Metadata } from "next";
import { CobraCalculator } from "@/components/distribution/calculators/CobraCalculator";
import { computeCobra } from "@/components/distribution/calculators/cobra";
import { ToolPage, type Faq, type RuleExplainer, type WorkedExample } from "@/components/distribution/calculators/ToolPage";
import { TOOLS, toolPath } from "@/components/distribution/calculators/registry";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { ExternalTextLink } from "@/components/rules/RuleCard";

const tool = TOOLS["cobra-deadline-calculator"];

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: toolPath(tool.slug) },
  openGraph: { title: tool.h1, description: tool.description, url: toolPath(tool.slug), images: [SHARE_IMAGE] },
};

const rules: RuleExplainer[] = [
  {
    rule: "Election deadline: at least 60 days from the later of two dates",
    detail:
      "The election period ends no earlier than 60 days after the later of the day your coverage ends and the day you're given the election notice. Plans can allow more time, so the date on your notice controls when it's later.",
    links: [
      { label: "29 U.S.C. § 1165(a)(1)", url: "https://www.law.cornell.edu/uscode/text/29/1165" },
      { label: "U.S. Department of Labor: COBRA", url: "https://www.dol.gov/agencies/ebsa/laws-and-regulations/laws/cobra" },
    ],
  },
  {
    rule: "First payment: 45 days after the day you elect",
    detail:
      "The first premium is due 45 days after you elect and covers the months back to when coverage ended. Later monthly payments generally have a 30-day grace period.",
    links: [
      { label: "29 U.S.C. § 1162(3)", url: "https://www.law.cornell.edu/uscode/text/29/1162" },
      { label: "26 C.F.R. § 54.4980B-8 (Q&A-5)", url: "https://www.law.cornell.edu/cfr/text/26/54.4980B-8" },
    ],
  },
  {
    rule: "Maximum length: 18 months after a job loss",
    detail:
      "We count 18 months of coverage starting the day after your job-based coverage ends. Plans that count from your last day of work end earlier, so treat this date as an estimate and check your notice.",
    links: [{ label: "29 U.S.C. § 1162(2)(A)", url: "https://www.law.cornell.edu/uscode/text/29/1162" }],
  },
  {
    rule: "Marketplace window: 60 days after coverage ends",
    detail:
      "Losing job-based coverage opens a 60-day Special Enrollment Period, counted from the last day of your old coverage. While you're enrolled in COBRA, you can't get Marketplace premium savings.",
    links: [
      { label: "45 C.F.R. § 155.420", url: "https://www.law.cornell.edu/cfr/text/45/155.420" },
      { label: "HealthCare.gov: losing job-based coverage", url: "https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/" },
    ],
  },
];

function example(title: string, given: string, input: Parameters<typeof computeCobra>[0], note?: string): WorkedExample {
  const r = computeCobra(input, new Date(Date.UTC(2026, 11, 1)));
  return {
    title,
    given,
    note,
    results: [
      { label: "Elect COBRA by", iso: r.electionDeadline },
      { label: "First payment due", iso: r.firstPaymentDue ?? r.latestFirstPayment },
      { label: "Marketplace window closes", iso: r.marketplaceDeadline },
      { label: "COBRA can last until about", iso: r.maximumEnd },
    ],
  };
}

const examples: WorkedExample[] = [
  example(
    "The notice arrives after coverage ends",
    "Coverage ends January 31, 2027; the election notice arrives February 10; you elect on March 1.",
    { coverageEnd: "2027-01-31", noticeDate: "2027-02-10", electionDate: "2027-03-01" },
    "The 60 days run from the notice, the later of the two dates.",
  ),
  example(
    "No notice date yet",
    "Coverage ends November 30, 2026, and you haven't received the notice.",
    { coverageEnd: "2026-11-30" },
    "Without a notice date we count from coverage end, the earliest the deadline can be. The first-payment date assumes you elect on the last day.",
  ),
];

const summary = {
  title: "COBRA deadlines at a glance",
  rows: [
    { what: "Choose COBRA", when: "At least 60 days, from the later of the day your coverage ends and the day you get the election notice" },
    { what: "First payment", when: "45 days after you choose it" },
    { what: "Monthly payments after that", when: "Each due date, plus a 30-day grace period" },
    { what: "Longest it can last", when: "Usually 18 months after a job loss" },
    { what: "Marketplace plan instead", when: "60 days after your job-based coverage ends" },
  ],
};

const edgeCases = [
  "A notice dated before your coverage ends doesn't shorten anything: the 60 days still start when coverage ends.",
  "If you haven't received a notice: the employer has 30 days to tell the plan, and the plan administrator 14 days to send the notice (44 days in total when the employer runs the plan) under 29 C.F.R. § 2590.606-4.",
  "Deadlines that fall on a weekend or holiday aren't moved here. Use the date on your notice and don't count on extra time.",
  "Employers with fewer than 20 employees usually aren't covered by federal COBRA; many states have their own continuation (\"mini-COBRA\") laws.",
];

const DOL_FAQ = "https://www.dol.gov/sites/dolgov/files/ebsa/about-ebsa/our-activities/resource-center/faqs/cobra-continuation-health-coverage-consumer.pdf";
const DOL_GUIDE = "https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/an-employees-guide-to-health-benefits-under-cobra";

const faq: Faq[] = [
  {
    q: "How long do I have to elect COBRA?",
    a: "At least 60 days, counted from the later of the day your coverage ends and the day you're given the election notice (29 U.S.C. § 1165). Your plan can give more time; if your notice shows a later date, that date applies.",
  },
  {
    q: "When is the first COBRA payment due?",
    a: "Within 45 days after the day you elect (29 U.S.C. § 1162(3)). It covers the months back to when your coverage ended, so it can be more than one month's premium.",
  },
  {
    q: "I said no to COBRA. Can I change my mind?",
    a: (
      <>
        Yes, as long as you&apos;re still inside the 60-day election period. Depending on your plan, coverage then starts either on the day you change your
        mind or back when your job-based coverage ended (<ExternalTextLink href={DOL_FAQ}>U.S. Department of Labor, COBRA FAQs</ExternalTextLink>).
      </>
    ),
  },
  {
    q: "What if I miss a COBRA payment?",
    a: (
      <>
        If the first payment isn&apos;t made within the 45 days, the plan can end your COBRA coverage. After that, each monthly payment has a 30-day grace
        period; if you don&apos;t pay in full by its end, coverage can end and the plan doesn&apos;t have to take you back. The plan doesn&apos;t have to
        send you a bill (<ExternalTextLink href={DOL_GUIDE}>U.S. Department of Labor, Worker&apos;s Guide to COBRA</ExternalTextLink>).
      </>
    ),
  },
  {
    q: "Is COBRA retroactive?",
    a: "Yes. If you elect within the election period, coverage reaches back to the day your job-based coverage ended (U.S. Department of Labor).",
  },
  {
    q: "How long does COBRA last after a layoff?",
    a: "Generally up to 18 months (29 U.S.C. § 1162(2)(A)). A disability determination can extend it to 29 months, and family members can get up to 36 months after a second qualifying event.",
  },
  {
    q: "What about a Marketplace plan?",
    a: "Losing job-based coverage opens a 60-day Special Enrollment Period (45 C.F.R. § 155.420). While you're enrolled in COBRA, you can't get Marketplace premium savings. Ending COBRA early by choice, or by not paying, generally doesn't open a new enrollment window (HealthCare.gov).",
  },
];

export default function CobraDeadlineCalculatorPage() {
  return (
    <ToolPage
      tool={tool}
      intro={
        <p>
          You have at least 60 days to choose COBRA, then 45 days from the day you choose it to make the first payment. Enter the last day of your
          job-based coverage to see your exact dates.
        </p>
      }
      calculator={<CobraCalculator />}
      summary={summary}
      checkedOn={tool.updatedOn}
      rules={rules}
      examples={examples}
      edgeCases={edgeCases}
      faq={faq}
    />
  );
}
