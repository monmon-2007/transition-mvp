import type { Metadata } from "next";
import Link from "next/link";
import { CoverageCostCalculator } from "@/components/distribution/calculators/CoverageCostCalculator";
import { checkTaxCreditIncome, compareCoverageCost, TAX_CREDIT_LIMITS, type CoverageCostInput } from "@/components/distribution/calculators/coverageCost";
import { ToolPage, type Faq, type RuleExplainer, type WorkedExample } from "@/components/distribution/calculators/ToolPage";
import { TOOLS, toolPath } from "@/components/distribution/calculators/registry";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { FEDERAL_LINKS } from "@/components/distribution/states";
import { usd } from "@/lib/rules/format";

const tool = TOOLS["cobra-vs-marketplace"];
const { coverageYear, sources } = TAX_CREDIT_LIMITS;
const limitFor = (people: number) => usd(checkTaxCreditIncome(people, 0).limit);

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: toolPath(tool.slug) },
  openGraph: { title: tool.h1, description: tool.description, url: toolPath(tool.slug), images: [SHARE_IMAGE] },
};

const HEALTHCARE_COBRA = { label: "HealthCare.gov: COBRA coverage", url: "https://www.healthcare.gov/unemployed/cobra-coverage/" };
const deadlineCalculator = (
  <Link href={toolPath("cobra-deadline-calculator")} className="font-medium text-primary underline-offset-2 hover:underline">
    COBRA deadline calculator
  </Link>
);

const rules: RuleExplainer[] = [
  {
    rule: "COBRA costs the full premium plus 2%",
    detail: "You pay the share you used to pay, the share your employer paid, and up to 2% more. You keep the same plan, doctors and network, and what you've already paid toward this year's deductible.",
    links: [
      { label: "29 U.S.C. § 1162(3)", url: "https://www.law.cornell.edu/uscode/text/29/1162" },
      { label: FEDERAL_LINKS.cobraFaq.label, url: FEDERAL_LINKS.cobraFaq.url },
    ],
  },
  {
    rule: "A Marketplace plan may cost less, but starts from zero",
    detail: "The deductible and out-of-pocket maximum begin again, and the network may be different. If you've already paid a lot toward this year's maximum, that can outweigh a lower premium.",
    links: [{ label: FEDERAL_LINKS.marketplaceSep.label, url: FEDERAL_LINKS.marketplaceSep.url }],
  },
  {
    rule: `The tax credit stops above an income limit: ${limitFor(1)} for one person, ${limitFor(4)} for four`,
    detail: `For ${coverageYear} coverage, the credit is available from 100% to 400% of the federal poverty line. One dollar over the limit means no credit. It's based on your income for the whole year, and severance counts.`,
    links: [sources.statute, sources.guidelines, { label: "26 C.F.R. § 1.36B-1(h)", url: "https://www.law.cornell.edu/cfr/text/26/1.36B-1" }],
  },
  {
    rule: "You can't get the credit while you're enrolled in COBRA",
    detail: "Being offered COBRA doesn't block the credit. Being enrolled in it does, for those months.",
    links: [{ label: "26 C.F.R. § 1.36B-2(c)(3)(iv)", url: "https://www.law.cornell.edu/cfr/text/26/1.36B-2" }],
  },
  {
    rule: "Dropping COBRA early usually doesn't let you switch",
    detail: "Outside Open Enrollment, ending COBRA by choice or by not paying doesn't open a new Marketplace window. Exceptions include COBRA running out and an employer that stops contributing to its cost.",
    links: [HEALTHCARE_COBRA],
  },
];

function example(title: string, given: string, input: CoverageCostInput, note: string): WorkedExample {
  const r = compareCoverageCost(input);
  return {
    title,
    given,
    note,
    results: [
      { label: "Premiums, COBRA", text: usd(r.premiums.cobra) },
      { label: "Premiums, Marketplace", text: usd(r.premiums.marketplace) },
      ...(r.highCare
        ? [
            { label: "With the most care costs, COBRA", text: usd(r.highCare.cobra) },
            { label: "With the most care costs, Marketplace", text: usd(r.highCare.marketplace) },
          ]
        : []),
    ],
  };
}

const examples: WorkedExample[] = [
  example(
    "Laid off early in the year",
    "COBRA is $850 a month and a Marketplace plan is $520. You need 10 months. Both plans have a $7,000 out-of-pocket maximum, and you've paid nothing toward it.",
    { cobraMonthly: 850, marketplaceMonthly: 520, months: 10, cobraOutOfPocketMax: 7_000, cobraPaidSoFar: 0, marketplaceOutOfPocketMax: 7_000 },
    "With nothing paid in yet, the lower premium decides it either way.",
  ),
  example(
    "Laid off late in the year, after a lot of care",
    "The same prices, but you need 3 months and you've already paid $6,000 toward your current plan's maximum.",
    { cobraMonthly: 850, marketplaceMonthly: 520, months: 3, cobraOutOfPocketMax: 7_000, cobraPaidSoFar: 6_000, marketplaceOutOfPocketMax: 7_000 },
    "Premiums favor the Marketplace plan. If you still need a lot of care this year, COBRA costs less in total.",
  ),
];

const edgeCases = [
  "COBRA reaches back to the day your job-based coverage ended if you elect within the election period and pay for those months.",
  "Signing a COBRA waiver isn't the same as waiting. You can change your mind within the election period, but some plans then start coverage from that day instead of going back.",
  "A spouse's employer plan is a third option. It usually must let you join if you ask within 30 days of losing coverage.",
  "Some employers pay part of COBRA for a few months. Compare the price after that ends too.",
  "Some states run their own Marketplace with extra savings or different dates. HealthCare.gov sends you to yours.",
];

const faq: Faq[] = [
  {
    q: "Is COBRA or a Marketplace plan cheaper after a layoff?",
    a: "It depends on your COBRA price, your income for the year, and how much you've already paid toward your deductible. Under the income limit, the tax credit can make a Marketplace plan much cheaper. Over it, compare the full prices.",
  },
  {
    q: "Does severance count as income for the tax credit?",
    a: "Yes. Severance is taxable income in the year it's paid, and so are unemployment benefits (IRS Publication 525). A large severance payment can push you over the limit for that year.",
  },
  {
    q: "What if I estimate my income wrong?",
    a: "If you got more credit than you qualify for, you repay the difference at tax time. For tax years after 2025, there's no cap on that repayment (IRS). Update your application when your income changes.",
  },
  {
    q: "How long do I have to choose?",
    a: <>Generally 60 days for each, but the two windows can start on different days. The {deadlineCalculator} shows both.</>,
  },
  {
    q: "When is Open Enrollment?",
    a: "On HealthCare.gov, Open Enrollment for 2027 coverage runs from November 1, 2026 to January 31, 2027. It usually ends January 15; this year's was extended. Some states with their own Marketplace use different dates.",
  },
  {
    q: "Can I start with COBRA and switch later?",
    a: "Within 60 days of losing your job-based coverage, or during Open Enrollment, yes. After that, you usually have to wait for the next Open Enrollment unless you have another qualifying event (HealthCare.gov).",
  },
];

export default function CobraVsMarketplacePage() {
  return (
    <ToolPage
      tool={tool}
      intro={<p>Enter the two prices to see what each would cost you, then check whether your income is under the tax credit limit. We compare; the choice is yours.</p>}
      calculator={<CoverageCostCalculator />}
      rules={rules}
      examples={examples}
      edgeCases={edgeCases}
      faq={faq}
    />
  );
}
