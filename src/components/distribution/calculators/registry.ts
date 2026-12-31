/** The public calculators (report edge 18). Final-paycheck pages are added at integration. */

export type ToolSlug =
  | "cobra-deadline-calculator"
  | "severance-review-period-calculator"
  | "h1b-grace-period-calculator"
  | "savings-runway-calculator"
  | "cobra-vs-marketplace";

export type ToolDef = {
  slug: ToolSlug;
  /** H1, mirroring the search query. */
  h1: string;
  /** <title> (the root layout appends "| NovaPivots"). */
  title: string;
  description: string;
  /** One line for lists and the embed frame's title attribute. */
  short: string;
  /** When the page's content last changed, for the sitemap; the rules' check date otherwise. */
  updatedOn?: string;
  /** Suggested iframe height in px. */
  embedHeight: number;
};

export const TOOLS: Record<ToolSlug, ToolDef> = {
  "cobra-deadline-calculator": {
    slug: "cobra-deadline-calculator",
    h1: "COBRA deadline calculator",
    title: "COBRA deadline calculator: 60 days to choose, 45 to pay",
    description:
      "You have at least 60 days to choose COBRA, then 45 days to make the first payment. Enter the day your coverage ends to see your exact dates, free.",
    updatedOn: "2026-12-31",
    short: "COBRA election deadline, first payment, 18-month maximum and Marketplace window.",
    embedHeight: 820,
  },
  "severance-review-period-calculator": {
    slug: "severance-review-period-calculator",
    h1: "Severance agreement review period calculator",
    title: "Severance review period calculator: 21 or 45 days, then 7 to revoke",
    description:
      "When your time to consider a severance agreement ends and the last day to revoke: the federal 21- or 45-day rule for workers 40 and older, and New York's 21-day law for any age.",
    short: "How long you have to consider an agreement and to revoke it: age 40 and older, or any age in New York.",
    embedHeight: 860,
  },
  "h1b-grace-period-calculator": {
    slug: "h1b-grace-period-calculator",
    h1: "H-1B grace period calculator (also L-1, O-1 and TN)",
    title: "H-1B grace period calculator: the 60-day estimate under the current rule",
    description:
      "The estimated end of the up-to-60-day grace period after a layoff for H-1B, L-1, O-1, TN, E-3 and similar workers, with the DHS proposal to end it and the options USCIS has described.",
    short: "The 60-day grace period estimate for H-1B, L-1, O-1, TN and E workers, with the DHS proposal.",
    embedHeight: 900,
  },
  "savings-runway-calculator": {
    slug: "savings-runway-calculator",
    h1: "How long will my savings last after a layoff?",
    title: "How long will my savings last after a layoff? Runway calculator",
    description:
      "Enter your savings and monthly spending to see how many months your money lasts after a layoff, with severance and unemployment counted, and what would change it.",
    short: "How many months your money lasts, with severance and unemployment counted.",
    embedHeight: 980,
  },
  "cobra-vs-marketplace": {
    slug: "cobra-vs-marketplace",
    h1: "COBRA vs. Marketplace: compare the cost",
    title: "COBRA vs. Marketplace after a layoff: cost calculator and rules",
    description:
      "Compare COBRA with a Marketplace plan after a layoff: premiums, what you've already paid toward your deductible, and whether your income is under the tax credit limit.",
    short: "Premiums, out-of-pocket costs and the income limit for the tax credit.",
    embedHeight: 1500,
  },
};

export const TOOL_LIST: ToolDef[] = Object.values(TOOLS);

export function isToolSlug(value: string): value is ToolSlug {
  return value in TOOLS;
}

export function toolPath(slug: ToolSlug): string {
  return `/tools/${slug}`;
}

export function embedPath(slug: ToolSlug): string {
  return `/embed/${slug}`;
}
