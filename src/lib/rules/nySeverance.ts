/**
 * New York's No Severance Ultimatums Act (Labor Law § 215-d; S372-A, ch. 459 of 2026):
 * at least 21 calendar days to consider a severance agreement and 7 to revoke, at any age.
 *
 * The bill took effect when signed. The governor's approval memo says the Legislature agreed
 * to move that date in the 2027 session. When that passes, update `NY_SEVERANCE` and the two
 * status texts here: the calculator and the New York guide both read them.
 */

import type { DeadlineSource } from "@/lib/deadlines";
import { longDate } from "./format";

export const NY_SEVERANCE = {
  considerDays: 21,
  revokeDays: 7,
  signedOn: "2026-12-14",
  /** Reported by a law firm, not yet law. */
  proposedStart: "2027-06-12",
  checkedOn: "2026-12-26",
} as const;

export const NY_SEVERANCE_LINKS = {
  statute: { label: "New York Labor Law § 215-d (New York State Senate)", url: "https://www.nysenate.gov/legislation/laws/LAB/215-D" },
  bill: { label: "Senate Bill S372-A: text and history", url: "https://www.nysenate.gov/legislation/bills/2025/S372/amendment/A" },
  definitions: { label: "New York Labor Law § 190 (definitions)", url: "https://www.nysenate.gov/legislation/laws/LAB/190" },
  memo: {
    label: "Sullivan & Cromwell: the governor's plan to extend the start date",
    url: "https://www.sullcrom.com/insights/blogs/2026/December/Governor-Hochul-Signs-New-Yorks-No-Severance-Ultimatums-Act",
  },
  proposedStart: {
    label: "Greenberg Traurig: agreement to delay to June 12, 2027",
    url: "https://www.legal500.com/intelligence/united-states/employment-and-hr/new-york-governor-signs-no-severance-ultimatums-act-announces-agreement-to-delay-effective-date-to-june-12-2027",
  },
} as const;

export const NY_SEVERANCE_SOURCE: DeadlineSource = {
  label: NY_SEVERANCE_LINKS.statute.label,
  url: NY_SEVERANCE_LINKS.statute.url,
  citation: "N.Y. Labor Law § 215-d",
  tier: "primary",
  verifiedOn: NY_SEVERANCE.checkedOn,
  effectiveFrom: NY_SEVERANCE.signedOn,
};

/** Shown with every New York result: the start date is unsettled. */
export const NY_SEVERANCE_STATUS =
  `New York's law took effect when it was signed on ${longDate(NY_SEVERANCE.signedOn)}, but the governor says the Legislature has agreed to a later start date. ` +
  `One law firm gives it as ${longDate(NY_SEVERANCE.proposedStart)}. As of ${longDate(NY_SEVERANCE.checkedOn)}, that change hasn't passed.`;

/** The short form, carried by each date (and into calendar files). */
export const NY_SEVERANCE_APPLIES_IF = "New York's law covers your agreement. Its start date may change.";

/** For an agreement received before the law was signed. */
export const NY_SEVERANCE_BEFORE_SIGNING = `You received this agreement before the law was signed, and the law doesn't say whether it covers you. An employment lawyer can tell you.`;
