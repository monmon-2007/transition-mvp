/**
 * The six states with WARN pages, hubs and printable checklists (report edges 17 and 19).
 * Official links only. Every URL below was loaded and matched its label on `verifiedOn`;
 * re-check them quarterly with the rest of the source links (report P2 calendar).
 */

export const WARN_STATE_CODES = ["CA", "NY", "TX", "WA", "NJ", "IL"] as const;
export type WarnStateCode = (typeof WARN_STATE_CODES)[number];

export type OfficialLink = { label: string; url: string; verifiedOn: string; note?: string };

export type WarnState = {
  code: WarnStateCode;
  name: string;
  /** URL segment: /warn/{slug}, /free-plan/{slug}. */
  slug: string;
  /** The agency that publishes the state's WARN notices. */
  agency: string;
  warnList: OfficialLink;
  /** Older notices that live on a different page, if any. */
  warnArchive?: OfficialLink;
  unemployment: OfficialLink;
  benefitCalculator: OfficialLink;
  rapidResponse: OfficialLink;
  localBoards?: OfficialLink;
  marketplace: OfficialLink;
};

const CHECKED = "2026-11-28";

export const WARN_STATES: Record<WarnStateCode, WarnState> = {
  CA: {
    code: "CA",
    name: "California",
    slug: "california",
    agency: "California Employment Development Department (EDD)",
    warnList: { label: "EDD: WARN notices and reports", url: "https://edd.ca.gov/en/jobs_and_training/Layoff_Services_WARN/", verifiedOn: CHECKED },
    unemployment: { label: "EDD: Unemployment benefits", url: "https://edd.ca.gov/en/unemployment/", verifiedOn: CHECKED },
    benefitCalculator: { label: "EDD: Unemployment benefits calculator", url: "https://edd.ca.gov/en/unemployment/UI-Calculator/", verifiedOn: CHECKED },
    rapidResponse: {
      label: "EDD: Layoff services, including Rapid Response",
      url: "https://edd.ca.gov/en/jobs_and_training/review-layoff-services/",
      verifiedOn: CHECKED,
    },
    localBoards: {
      label: "EDD: Local workforce development areas (find your local board)",
      url: "https://edd.ca.gov/en/jobs_and_training/Local_Area_Listing/",
      verifiedOn: CHECKED,
      note: "Santa Clara and San Mateo counties are served by NOVAworks.",
    },
    marketplace: { label: "Covered California (the state's health insurance marketplace)", url: "https://www.coveredca.com/", verifiedOn: CHECKED },
  },
  NY: {
    code: "NY",
    name: "New York",
    slug: "new-york",
    agency: "New York State Department of Labor",
    warnList: { label: "NY DOL: WARN dashboard", url: "https://dol.ny.gov/warn-dashboard", verifiedOn: CHECKED },
    warnArchive: {
      label: "NY DOL: Legacy WARN notices",
      url: "https://dol.ny.gov/warn-notices",
      verifiedOn: CHECKED,
      note: "Notices from before April 1, 2025.",
    },
    unemployment: { label: "NY DOL: Unemployment services", url: "https://dol.ny.gov/unemployment/unemployment-insurance-assistance", verifiedOn: CHECKED },
    benefitCalculator: {
      label: "NY DOL: Estimate your weekly unemployment benefit",
      url: "https://dol.ny.gov/estimate-weekly-unemployment-insurance-benefits",
      verifiedOn: CHECKED,
      note: "Opens NY DOL's benefit rate calculator.",
    },
    rapidResponse: { label: "NY DOL: Rapid Response services for jobseekers", url: "https://dol.ny.gov/rapid-response-services-jobseekers", verifiedOn: CHECKED },
    marketplace: { label: "NY State of Health (the state's health plan marketplace)", url: "https://nystateofhealth.ny.gov/", verifiedOn: CHECKED },
  },
  TX: {
    code: "TX",
    name: "Texas",
    slug: "texas",
    agency: "Texas Workforce Commission",
    warnList: { label: "TWC: WARN notices", url: "https://www.twc.texas.gov/data-reports/warn-notice", verifiedOn: CHECKED },
    unemployment: { label: "TWC: Unemployment benefits", url: "https://www.twc.texas.gov/programs/unemployment-benefits", verifiedOn: CHECKED },
    benefitCalculator: {
      label: "TWC: Eligibility and benefit amounts",
      url: "https://www.twc.texas.gov/programs/unemployment-benefits/eligibility-benefit-amounts",
      verifiedOn: CHECKED,
      note: "Links to TWC's benefit estimator.",
    },
    rapidResponse: {
      label: "TWC: Rapid Response",
      url: "https://www.twc.texas.gov/employer-resources/rapid-response",
      verifiedOn: CHECKED,
      note: "Points to local Workforce Solutions offices.",
    },
    marketplace: { label: "HealthCare.gov (the Marketplace for Texas)", url: "https://www.healthcare.gov/", verifiedOn: CHECKED },
  },
  WA: {
    code: "WA",
    name: "Washington",
    slug: "washington",
    agency: "Washington State Employment Security Department (ESD)",
    warnList: { label: "ESD: WARN layoff and closure database", url: "https://esd.wa.gov/about-employees/WARN", verifiedOn: CHECKED },
    unemployment: { label: "ESD: Unemployment benefits", url: "https://esd.wa.gov/unemployment", verifiedOn: CHECKED },
    benefitCalculator: {
      label: "ESD: Estimate your benefit",
      url: "https://esd.wa.gov/get-financial-help/unemployment-benefits/estimate-your-benefit",
      verifiedOn: CHECKED,
    },
    rapidResponse: {
      label: "ESD: Get help with layoffs (Rapid Response)",
      url: "https://esd.wa.gov/employer-requirements/layoffs-and-employee-notifications/get-help-layoffs",
      verifiedOn: CHECKED,
    },
    marketplace: { label: "Washington Healthplanfinder (the state's marketplace)", url: "https://www.wahealthplanfinder.org/", verifiedOn: CHECKED },
  },
  NJ: {
    code: "NJ",
    name: "New Jersey",
    slug: "new-jersey",
    agency: "New Jersey Department of Labor and Workforce Development",
    warnList: {
      label: "NJ DOL: WARN notices (links to the notice archive)",
      url: "https://www.nj.gov/labor/business-services/layoffs-and-closing/file-warn-notice/",
      verifiedOn: CHECKED,
    },
    unemployment: { label: "NJ DOL: Division of Unemployment Insurance", url: "https://www.nj.gov/labor/myunemployment/", verifiedOn: CHECKED },
    benefitCalculator: {
      label: "NJ DOL: How we calculate benefits",
      url: "https://www.nj.gov/labor/myunemployment/before/about/calculator/",
      verifiedOn: CHECKED,
      note: "New Jersey explains its formula rather than offering an interactive calculator.",
    },
    rapidResponse: {
      label: "NJ DOL: Rapid Response (on the WARN page)",
      url: "https://www.nj.gov/labor/business-services/layoffs-and-closing/file-warn-notice/",
      verifiedOn: CHECKED,
      note: "Rapid Response: RapidResponse@dol.nj.gov or 1-800-343-3919.",
    },
    marketplace: { label: "Get Covered New Jersey (the state's marketplace)", url: "https://nj.gov/getcoverednj/", verifiedOn: CHECKED },
  },
  IL: {
    code: "IL",
    name: "Illinois",
    slug: "illinois",
    agency: "Illinois Department of Commerce and Economic Opportunity (DCEO)",
    warnList: { label: "DCEO: Notices of layoffs and closures (WARN)", url: "https://dceo.illinois.gov/workforcedevelopment/warn.html", verifiedOn: CHECKED },
    unemployment: { label: "IDES: Unemployment insurance", url: "https://ides.illinois.gov/unemployment.html", verifiedOn: CHECKED },
    benefitCalculator: {
      label: "IDES: Unemployment insurance information (weekly benefit amount table)",
      url: "https://ides.illinois.gov/unemployment/insurance.html",
      verifiedOn: CHECKED,
    },
    rapidResponse: {
      label: "Illinois workNet (DCEO): Layoff assistance for workers",
      url: "https://www.illinoisworknet.com/LayoffRecovery/Pages/LayoffAssistanceforWorkers.aspx",
      verifiedOn: CHECKED,
    },
    marketplace: { label: "Get Covered Illinois (the state's marketplace)", url: "https://getcovered.illinois.gov/", verifiedOn: CHECKED },
  },
};

/** Federal pages used on every state's pages. */
export const FEDERAL_LINKS = {
  cobra: { label: "U.S. Department of Labor: COBRA continuation coverage", url: "https://www.dol.gov/agencies/ebsa/laws-and-regulations/laws/cobra", verifiedOn: CHECKED },
  cobraFaq: {
    label: "U.S. Department of Labor: FAQs on COBRA for workers",
    url: "https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/faqs/cobra-continuation-health-coverage-workers",
    verifiedOn: CHECKED,
  },
  marketplaceSep: {
    label: "HealthCare.gov: Special enrollment after losing job-based coverage",
    url: "https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/",
    verifiedOn: CHECKED,
  },
  warn: { label: "U.S. Department of Labor: WARN Act", url: "https://www.dol.gov/agencies/eta/layoffs/warn", verifiedOn: CHECKED },
  lastPaycheck: { label: "U.S. Department of Labor: Last paycheck", url: "https://www.dol.gov/general/topic/wages/lastpaycheck", verifiedOn: CHECKED },
  owbpaStatute: { label: "29 U.S.C. § 626(f) (Cornell LII)", url: "https://www.law.cornell.edu/uscode/text/29/626", verifiedOn: CHECKED },
  owbpaRegulation: { label: "29 C.F.R. § 1625.22 (Cornell LII)", url: "https://www.law.cornell.edu/cfr/text/29/1625.22", verifiedOn: CHECKED },
  graceRule: { label: "8 C.F.R. § 214.1 (Cornell LII)", url: "https://www.law.cornell.edu/cfr/text/8/214.1", verifiedOn: CHECKED },
  graceProposal: {
    label: "Federal Register document 2026-18631 (proposed rule)",
    url: "https://www.govinfo.gov/content/pkg/FR-2026-09-11/html/2026-18631.htm",
    verifiedOn: CHECKED,
  },
} satisfies Record<string, OfficialLink>;

export function isWarnState(code: string | null | undefined): code is WarnStateCode {
  return !!code && (WARN_STATE_CODES as readonly string[]).includes(code.toUpperCase());
}

export function stateByCode(code: string | null | undefined): WarnState | null {
  return code && isWarnState(code) ? WARN_STATES[code.toUpperCase() as WarnStateCode] : null;
}

export function stateBySlug(slug: string | null | undefined): WarnState | null {
  if (!slug) return null;
  return Object.values(WARN_STATES).find((s) => s.slug === slug.toLowerCase()) ?? null;
}
