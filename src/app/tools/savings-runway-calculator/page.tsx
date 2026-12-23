import type { Metadata } from "next";
import { SavingsRunwayCalculator } from "@/components/distribution/calculators/SavingsRunwayCalculator";
import { monthsText, runwayMonths, type RunwayInput } from "@/components/distribution/calculators/savingsRunway";
import { ToolPage, type Faq, type RuleExplainer, type WorkedExample } from "@/components/distribution/calculators/ToolPage";
import { TOOLS, toolPath } from "@/components/distribution/calculators/registry";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { UI_META } from "@/lib/rules/unemployment";

const tool = TOOLS["savings-runway-calculator"];

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: toolPath(tool.slug) },
  openGraph: { title: tool.h1, description: tool.description, url: toolPath(tool.slug), images: [SHARE_IMAGE] },
};

const IRS_525 = { label: "IRS Publication 525: Taxable and nontaxable income", url: "https://www.irs.gov/publications/p525" };

const rules: RuleExplainer[] = [
  {
    rule: "Savings plus severance, divided by what you're short each month",
    detail:
      "Your monthly shortfall is your spending minus other income. While unemployment benefits last, they shrink the shortfall. After they end, the full shortfall comes out of savings. We round down.",
    links: [],
  },
  {
    rule: "Unemployment: your state's maximum amount and weeks",
    detail:
      "Weekly benefits are converted to months at 52 weeks a year. If you leave the weeks blank, we use the most your state allows. Your state decides the amount and how long you get it.",
    links: [{ label: UI_META.benefits.shortLabel, url: UI_META.benefits.url }],
  },
  {
    rule: "Severance: enter it after taxes",
    detail: "Severance is taxed as wages, so the deposit is smaller than the number in your agreement. HR or your last pay stub can show what was withheld.",
    links: [IRS_525],
  },
];

function example(title: string, given: string, input: RunwayInput, note?: string): WorkedExample {
  return {
    title,
    given,
    note,
    results: [
      { label: "Money lasts", text: monthsText(runwayMonths(input)) },
      { label: "Spending 20% less", text: monthsText(runwayMonths({ ...input, monthlySpending: input.monthlySpending * 0.8 })) },
    ],
  };
}

const examples: WorkedExample[] = [
  example(
    "Savings and severance only",
    "$30,000 saved, $18,000 of severance after taxes, and $6,000 of monthly spending.",
    { savings: 30_000, severance: 18_000, monthlySpending: 6_000 },
  ),
  example(
    "With unemployment benefits",
    "The same, plus $600 a week in unemployment for 26 weeks.",
    { savings: 30_000, severance: 18_000, monthlySpending: 6_000, weeklyBenefit: 600, benefitWeeks: 26 },
    "Benefits cover part of the first six months, so the savings last longer.",
  ),
];

const edgeCases = [
  "Severance can delay or reduce unemployment in some states. If yours does, the benefit starts later than this assumes.",
  "Severance paid over several months is counted as if it arrived at the start. The total time comes out the same unless the money runs out first.",
  "Unemployment benefits are taxable income, so part of them may be owed back at tax time.",
  "Yearly bills such as insurance or property tax are easy to miss. Add a twelfth of each to your monthly spending.",
];

const faq: Faq[] = [
  {
    q: "How do I work out my monthly spending?",
    a: "Add up the last three months of bank and card statements and divide by three. Then add what your job used to cover, such as health coverage, and take out what stops, such as commuting.",
  },
  {
    q: "Should I count my 401(k)?",
    a: "This calculator leaves it out. Early withdrawals are usually taxed and can carry an added 10% tax, so the amount you'd keep is smaller than the balance.",
  },
  {
    q: "When does unemployment start?",
    a: "Contact your state's program as soon as you can after your last day (U.S. Department of Labor). Most states pay from the week you file, not your last day, and many have a one-week waiting period.",
  },
];

export default function SavingsRunwayCalculatorPage() {
  return (
    <ToolPage
      tool={tool}
      intro={<p>Enter what you have and what you spend. You&apos;ll see how many months the money lasts, about when it runs out, and what would change that.</p>}
      calculator={<SavingsRunwayCalculator />}
      rules={rules}
      examples={examples}
      edgeCases={edgeCases}
      faq={faq}
    />
  );
}
