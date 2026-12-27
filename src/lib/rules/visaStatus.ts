import { SOURCES } from "@/lib/deadlines";

/**
 * Visa facts that change, in one place. To re-check:
 *  - The 60-day rule: 8 CFR 214.1(l)(2) at ecfr.gov. Update SOURCES.visaGrace.verifiedOn.
 *  - The proposal to end it: Federal Register, RIN 1615-AD22, for a final rule.
 *  - The $100,000 payment: Proclamation 11069 (runs to Sept 21, 2027) and the appeals. The
 *    First Circuit hears No. 26-1699 on Jan 7, 2027.
 */
export const VISA_RULES_CHECKED: string = SOURCES.visaGrace.verifiedOn;

/** The date the $100,000 H-1B payment's court status was last confirmed. */
export const H1B_PAYMENT_STATUS_CHECKED = "2026-12-26";

/** USCIS marks this page "Archived Content" and says its information is out of date. */
export const USCIS_OPTIONS_PAGE = {
  label: "USCIS: options after employment ends (archived page)",
  url: "https://www.uscis.gov/working-in-the-united-states/information-for-employers-and-employees/options-for-nonimmigrant-workers-following-termination-of-employment",
};

export const USCIS_OPTIONS_NOTE =
  "USCIS now marks its page with these options as out of date. Confirm any of them with an immigration attorney before you rely on it.";
