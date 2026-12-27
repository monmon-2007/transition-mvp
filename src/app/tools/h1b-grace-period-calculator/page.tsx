import type { Metadata } from "next";
import { longDate } from "@/lib/rules/format";
import { USCIS_OPTIONS_PAGE, VISA_RULES_CHECKED } from "@/lib/rules/visaStatus";
import { GracePeriodCalculator } from "@/components/distribution/calculators/GracePeriodCalculator";
import { computeGracePeriod } from "@/components/distribution/calculators/gracePeriod";
import { ToolPage, type Faq, type RuleExplainer, type WorkedExample } from "@/components/distribution/calculators/ToolPage";
import { TOOLS, toolPath } from "@/components/distribution/calculators/registry";
import { SHARE_IMAGE } from "@/components/distribution/site";

const tool = TOOLS["h1b-grace-period-calculator"];

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: toolPath(tool.slug) },
  openGraph: { title: tool.h1, description: tool.description, url: toolPath(tool.slug), images: [SHARE_IMAGE] },
};

const RULE = { label: "8 C.F.R. § 214.1(l)(2)", url: "https://www.law.cornell.edu/cfr/text/8/214.1" };
const PROPOSAL = { label: "Federal Register 2026-18631 (proposed rule)", url: "https://www.govinfo.gov/content/pkg/FR-2026-09-11/html/2026-18631.htm" };

const rules: RuleExplainer[] = [
  {
    rule: "Up to 60 days, or the end of your authorized stay if sooner",
    detail:
      "Under the current rule, DHS may allow E-1, E-2, E-3, H-1B, H-1B1, L-1, O-1 and TN workers up to 60 consecutive days after employment ends, or until the end of the authorized validity period if that's shorter, once per authorization period. We count 60 days from your last day of employment and show the earlier of that date and the stay end you enter.",
    links: [RULE],
  },
  {
    rule: "What the grace period does and doesn't do",
    detail: "It doesn't allow you to work, and DHS may shorten or deny it. Some attorneys have reported enforcement notices issued during this period.",
    links: [RULE],
  },
  {
    rule: "The proposal to end it",
    detail:
      "On September 11, 2026, DHS proposed eliminating this grace period. Comments closed November 10, 2026. It is a proposal, not a final rule, so this calculator still applies the current rule.",
    links: [PROPOSAL],
  },
  {
    rule: "Options USCIS has described",
    detail:
      "The list under the calculator follows USCIS's published options for workers whose employment ends. USCIS now marks that page as out of date, so we also link the regulations behind it. Which, if any, fits you is a legal question.",
    links: [
      USCIS_OPTIONS_PAGE,
      { label: "New employer: 8 C.F.R. § 214.2(h)(2)(i)(H)", url: "https://www.law.cornell.edu/cfr/text/8/214.2" },
      { label: "Change of status: 8 C.F.R. § 248.1", url: "https://www.law.cornell.edu/cfr/text/8/248.1" },
      { label: "Compelling circumstances: 8 C.F.R. § 204.5(p)", url: "https://www.law.cornell.edu/cfr/text/8/204.5" },
    ],
  },
];

function example(title: string, given: string, input: Parameters<typeof computeGracePeriod>[0], note?: string): WorkedExample {
  const r = computeGracePeriod(input, new Date(Date.UTC(2026, 11, 1)));
  return { title, given, note, results: [{ label: "Estimated end of the grace period", iso: r.end }] };
}

const examples: WorkedExample[] = [
  example(
    "Plenty of time left on the I-94",
    "H-1B, last day January 31, 2027, authorized stay until October 1, 2028.",
    { classification: "H-1B", lastDay: "2027-01-31", stayEnd: "2028-10-01" },
    "60 days after the last day comes first.",
  ),
  example(
    "The I-94 ends sooner",
    "TN, last day January 31, 2027, authorized stay until March 15, 2027.",
    { classification: "TN", lastDay: "2027-01-31", stayEnd: "2027-03-15" },
    "The authorized stay ends before the 60 days do, so it's the end date.",
  ),
];

const edgeCases = [
  "The grace period is available once per authorization period; one used earlier in the same period may not be available again.",
  "Which day counts as your last day of employment can depend on how your employer ends the job (for example, paid leave). An immigration attorney can confirm the date that applies to you.",
  "If the proposed rule becomes final, it would apply as stated in the final rule, which may set its own effective date.",
  "Dates that fall on a weekend or holiday aren't moved here.",
];

const faq: Faq[] = [
  {
    q: "How long is the H-1B grace period?",
    a: "Under the current rule, up to 60 consecutive days after employment ends, or until your authorized stay ends if that's sooner, once per authorization period (8 C.F.R. § 214.1(l)(2)). DHS may shorten or deny it, and it doesn't allow you to work.",
  },
  {
    q: "Which visas does it cover?",
    a: "E-1, E-2, E-3, H-1B, H-1B1, L-1, O-1 and TN (8 C.F.R. § 214.1(l)(2)).",
  },
  {
    q: "Is the grace period being eliminated?",
    a: `DHS proposed eliminating it on September 11, 2026 (Federal Register document 2026-18631). Public comments closed November 10, 2026. As of ${longDate(VISA_RULES_CHECKED)}, it is a proposal, not a final rule.`,
  },
  {
    q: "When do the 60 days start?",
    a: "We count from your last day of employment: with a last day of January 31, 2027, the estimate is April 1, 2027. USCIS decides how the period applies to you.",
  },
  {
    q: "What are my options during the grace period?",
    a: "The list under the calculator shows the options USCIS has described. Which, if any, fits your situation is a legal question. An immigration attorney or a DOJ-accredited representative can advise you.",
  },
];

export default function GracePeriodCalculatorPage() {
  return (
    <ToolPage
      tool={tool}
      intro={
        <p>
          For H-1B, L-1, O-1, TN, E-3, H-1B1, E-1 and E-2 workers whose job ended: the estimated end of the grace period under the current rule, beside
          the DHS proposal to end it. NovaPivots is not a law firm and does not give immigration advice.
        </p>
      }
      calculator={<GracePeriodCalculator />}
      rules={rules}
      examples={examples}
      edgeCases={edgeCases}
      faq={faq}
      checkedOn={VISA_RULES_CHECKED}
    />
  );
}
