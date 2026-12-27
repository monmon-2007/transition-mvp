/**
 * Facts for one group in one layoff that the state's notice doesn't have, such as a union's
 * own last payroll day and contract deadlines. Written by hand from the sources listed, and
 * keyed by the notice's page path. Every date counts from `lastDay`; a test checks the counting.
 *
 * To add a group: read its sources, add an entry here, and set `checkedOn`.
 */

export type GroupSource = { label: string; url: string };

export type GroupDate = { date: string; title: string; detail: string; source: GroupSource };

export type GroupFacts = {
  /** Section heading and the name on the "use this date" button. */
  title: string;
  shortName: string;
  lastDay: string;
  intro: string;
  dates: GroupDate[];
  /** Paragraphs without a date of their own. */
  pay: { text: string; source: GroupSource }[];
  others?: { text: string; source: GroupSource };
  note: string;
  checkedOn: string;
};

const SPEEA_NOTICES = { label: "SPEEA, December 9, 2026", url: "https://speea.org/speea-taking-steps-to-help-332-laid-off-boeing-workers/" };
const SPEEA_FAQ = { label: "SPEEA layoff FAQ, revised December 14, 2026 (PDF)", url: "https://speea.org/wp-content/uploads/2026/12/speea-faq-2026-11_rev121426.pdf" };
const SPEEA_BENEFITS = { label: "SPEEA layoff benefits table", url: "https://speea.org/member-center/layoff-information/" };
const SPEEA_REPEAT = { label: "SPEEA, December 17, 2026", url: "https://speea.org/speea-urges-boeing-help-laid-off-members-not-eligible-for-minimum-payout/" };
const BOEING_SUMMARY = { label: "Boeing benefits summary, April 2023, posted by SPEEA (PDF)", url: "https://speea.org/wp-content/uploads/2026/01/WhenYouLeaveBoeing_2023_speea.pdf" };
const IAM_DATE = {
  label: "KOMO News, December 10, 2026, quoting IAM District 751",
  url: "https://komonews.com/news/local/boeing-to-lay-off-300-washington-engineering-technical-employees-in-newest-round-of-cuts-designer-analyst-specialist-scientists-union-economy-airplane-factory-jobs-employment-strike-financial-loss-washington-renton-seattle",
};

const GROUP_FACTS: Record<string, GroupFacts> = {
  "boeing/wa-2027-01-22": {
    title: "If you're represented by SPEEA (Prof or Tech)",
    shortName: "SPEEA",
    lastDay: "2027-02-12",
    intro:
      "The state's list says January 22. SPEEA says February 12, 2027 is the last day on the payroll for the 332 workers it represents who got notices in the week of December 9, even if they're sent home sooner. These dates count from February 12. If your own notice says something else, go by your notice.",
    dates: [
      { date: "2027-02-12", title: "Last day on the payroll", detail: "You may stop working well before this.", source: SPEEA_NOTICES },
      { date: "2027-02-28", title: "Active medical and dental coverage generally ends", detail: "The last day of the month you leave.", source: BOEING_SUMMARY },
      { date: "2027-03-15", title: "Last day to convert Boeing life insurance to your own policy", detail: "31 days after your last day of employment.", source: BOEING_SUMMARY },
      {
        date: "2027-04-13",
        title: "Last day to sign up for priority recall",
        detail: "Within 60 days of layoff, then again each half-year, for up to three years. Taking your layoff pay as a lump sum gives up recall rights.",
        source: SPEEA_FAQ,
      },
      {
        date: "2027-04-29",
        title: "Earliest deadline to elect COBRA",
        detail: "60 days after coverage ends. It's later if your election notice comes later, so use the date printed on that notice.",
        source: BOEING_SUMMARY,
      },
      {
        date: "2027-05-31",
        title: "Lower-cost COBRA ends",
        detail:
          "Boeing subsidizes COBRA for three months. Its summary says you pay the regular employee amount during that time, and that the subsidy stops sooner if you join another employer's plan. After that you pay the full premium.",
        source: BOEING_SUMMARY,
      },
    ],
    pay: [
      {
        text: "Layoff pay: with at least one year of service, one week of pay for each full year, from 4 up to 26 weeks. You can take it as continued income or as a lump sum.",
        source: SPEEA_FAQ,
      },
      {
        text: "Release: SPEEA's table says a voluntary layoff, or one caused by work moving elsewhere, requires signing a release. Before you sign, check how long you have to decide.",
        source: SPEEA_BENEFITS,
      },
      {
        text: "Laid off before? SPEEA says a Boeing policy stops this pay for people laid off a second time within three years of their first layoff. It has asked Boeing to go beyond that minimum.",
        source: SPEEA_REPEAT,
      },
    ],
    others: {
      text: "In IAM District 751? The union says layoffs are expected to begin February 12, 2027 too. Your contract is different, so ask the union about pay, coverage and recall.",
      source: IAM_DATE,
    },
    note: "Boeing's summary is from 2023 and SPEEA has a newer contract, so confirm with SPEEA or Boeing Worklife before you rely on a date. NovaPivots isn't connected to Boeing, SPEEA or the IAM.",
    checkedOn: "2026-12-26",
  },
};

export function groupFactsFor(n: { company_slug: string; url_key: string }): GroupFacts | null {
  return GROUP_FACTS[`${n.company_slug}/${n.url_key}`] ?? null;
}

export const GROUP_FACT_PATHS = Object.keys(GROUP_FACTS);
