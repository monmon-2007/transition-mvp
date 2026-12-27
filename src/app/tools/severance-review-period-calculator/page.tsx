import type { Metadata } from "next";
import Link from "next/link";
import { SeveranceReviewCalculator } from "@/components/distribution/calculators/SeveranceReviewCalculator";
import { computeReviewPeriod } from "@/components/distribution/calculators/reviewPeriod";
import { ToolPage, type Faq, type RuleExplainer, type WorkedExample } from "@/components/distribution/calculators/ToolPage";
import { TOOLS, toolPath } from "@/components/distribution/calculators/registry";
import { guidePath } from "@/components/distribution/guides";
import { SHARE_IMAGE } from "@/components/distribution/site";
import { NY_SEVERANCE_LINKS, NY_SEVERANCE_STATUS } from "@/lib/rules/nySeverance";

const tool = TOOLS["severance-review-period-calculator"];

export const metadata: Metadata = {
  title: tool.title,
  description: tool.description,
  alternates: { canonical: toolPath(tool.slug) },
  openGraph: { title: tool.h1, description: tool.description, url: toolPath(tool.slug), images: [SHARE_IMAGE] },
};

const LII_626 = { label: "29 U.S.C. § 626(f)", url: "https://www.law.cornell.edu/uscode/text/29/626" };
const LII_1625 = { label: "29 C.F.R. § 1625.22", url: "https://www.law.cornell.edu/cfr/text/29/1625.22" };

const rules: RuleExplainer[] = [
  {
    rule: "21 days, or 45 days for a group program",
    detail:
      "Workers 40 and older must be given at least 21 days to consider a release of age-discrimination claims, or at least 45 days when the offer is part of an exit or termination program for a group. We count from the day you received the final offer.",
    links: [LII_626, LII_1625],
  },
  {
    rule: "A material change restarts the clock",
    detail: "Material changes to the final offer restart the 21 or 45 days; changes that aren't material don't.",
    links: [{ label: "29 C.F.R. § 1625.22(e)(4)", url: LII_1625.url }],
  },
  {
    rule: "7 days to revoke after signing",
    detail:
      "For at least 7 days after you sign, you can revoke, and the agreement can't take effect until that period ends. The 7 days can't be shortened. Signing before the review period ends is allowed when it's your own choice.",
    links: [{ label: "29 U.S.C. § 626(f)(1)(G)", url: LII_626.url }, { label: "29 C.F.R. § 1625.22(e)(6)", url: LII_1625.url }],
  },
  {
    rule: "Group programs: what your packet should include",
    detail:
      "In a group program, the employer must give workers 40 and older, in writing, who was covered, the eligibility factors, the time limits, and the job titles and ages of those selected and not selected in the same unit.",
    links: [{ label: "29 U.S.C. § 626(f)(1)(H)", url: LII_626.url }, { label: "29 C.F.R. § 1625.22(f)", url: LII_1625.url }],
  },
  {
    rule: "New York: 21 days and 7 to revoke, at any age",
    detail: `New York's No Severance Ultimatums Act covers workers of any age. For workers 40 and older, the federal periods are the same or longer, so we use those. ${NY_SEVERANCE_STATUS}`,
    links: [NY_SEVERANCE_LINKS.statute, NY_SEVERANCE_LINKS.bill, NY_SEVERANCE_LINKS.memo, NY_SEVERANCE_LINKS.proposedStart],
  },
];

function example(title: string, given: string, input: Parameters<typeof computeReviewPeriod>[0], note?: string): WorkedExample {
  const r = computeReviewPeriod(input, new Date(Date.UTC(2026, 11, 1)));
  return {
    title,
    given,
    note,
    results: [
      { label: "Review period ends", iso: r.reviewEnds },
      { label: "Last day to revoke", iso: r.revokeBy },
    ],
  };
}

const examples: WorkedExample[] = [
  example(
    "One person, signed early",
    "You're 52, received an individual offer on March 2, 2027, and signed on March 10.",
    { received: "2027-03-02", program: "individual", age40: "yes", newYork: "no", signed: "2027-03-10" },
    "Signing on day 8 is allowed; the 7 days to revoke start from the signature.",
  ),
  example(
    "A group layoff",
    "You're 44 and one of many offered the same package on January 15, 2027; you haven't signed.",
    { received: "2027-01-15", program: "group", age40: "yes", newYork: "no" },
    "No signature yet, so the revocation date isn't fixed: it's 7 days after you sign.",
  ),
];

const edgeCases = [
  "Under 40, the federal periods don't apply. New York's law may; we don't check other states. Your agreement or plan may still set a deadline.",
  "If you received a revised offer, count from the revised one when the change is material.",
  "Your agreement may give more time than the legal minimum; the calculator shows the minimum.",
  "Deadlines that fall on a weekend or holiday aren't moved here.",
  "Staged layoffs under one program can need cumulative age lists; ask HR for the full list if yours looks incomplete.",
];

const faq: Faq[] = [
  {
    q: "How long do I have to consider a severance agreement?",
    a: "If you're 40 or older and the agreement releases age-discrimination claims, at least 21 days, or at least 45 days when the offer is part of a group program (29 U.S.C. § 626(f)(1)(F)). Your agreement may give you more.",
  },
  {
    q: "When does the review period start?",
    a: "When you receive the final offer. A material change to the offer restarts the period (29 C.F.R. § 1625.22(e)(4)).",
  },
  {
    q: "Can I sign before the period ends?",
    a: "Yes, when it's your own choice and not pressured. Signing early starts the 7-day revocation period (29 C.F.R. § 1625.22(e)(6)).",
  },
  {
    q: "How does the 7-day revocation period work?",
    a: "For at least 7 days after you sign, you can revoke in writing, following the agreement's instructions, and the agreement can't take effect until that period ends. It can't be shortened (29 U.S.C. § 626(f)(1)(G)).",
  },
  {
    q: "What if I'm under 40?",
    a: (
      <>
        The federal periods cover workers 40 and older. New York has a new law that covers any age, though its start date may change:{" "}
        <Link href={guidePath("new-york-severance-agreement")} className="font-medium text-primary underline-offset-2 hover:underline">
          severance agreements in New York
        </Link>
        . Elsewhere, find the deadline in your agreement; an employment lawyer can tell you whether other rules apply.
      </>
    ),
  },
];

export default function SeveranceReviewPeriodCalculatorPage() {
  return (
    <ToolPage
      tool={tool}
      intro={
        <p>
          When your time to consider a severance agreement ends, and the last day to revoke after you sign. Covers the federal rule for workers 40 and older, and New
          York&apos;s law for workers of any age.
        </p>
      }
      calculator={<SeveranceReviewCalculator />}
      rules={rules}
      examples={examples}
      edgeCases={edgeCases}
      faq={faq}
    />
  );
}
