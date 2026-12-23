import type { Metadata } from "next";
import { CobraCalculator } from "@/components/distribution/calculators/CobraCalculator";
import { computeCobra } from "@/components/distribution/calculators/cobra";
import { ToolPage, type Faq, type RuleExplainer, type WorkedExample } from "@/components/distribution/calculators/ToolPage";
import { TOOLS, toolPath } from "@/components/distribution/calculators/registry";
import { SHARE_IMAGE } from "@/components/distribution/site";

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

const edgeCases = [
  "A notice dated before your coverage ends doesn't shorten anything: the 60 days still start when coverage ends.",
  "If you haven't received a notice: the employer has 30 days to tell the plan, and the plan administrator 14 days to send the notice (44 days in total when the employer runs the plan) under 29 C.F.R. § 2590.606-4.",
  "Deadlines that fall on a weekend or holiday aren't moved here. Use the date on your notice and don't count on extra time.",
  "Employers with fewer than 20 employees usually aren't covered by federal COBRA; many states have their own continuation (\"mini-COBRA\") laws.",
];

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
      intro={<p>Enter the last day of your job-based coverage. You&apos;ll get your COBRA election deadline, first-payment date, 18-month maximum and Marketplace window, each with its federal rule.</p>}
      calculator={<CobraCalculator />}
      rules={rules}
      examples={examples}
      edgeCases={edgeCases}
      faq={faq}
    />
  );
}
