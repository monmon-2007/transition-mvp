/**
 * Supplemental-wage withholding on severance, PTO payouts and bonuses (edge 23).
 * Withholding, not tax: the copy always says so. State withholding isn't estimated yet.
 */

import { taxYear, toProvenance } from "./tax";
import type { Provenance } from "./provenance";

export type WithholdingInputs = {
  /** Gross supplemental pay in this payment (severance + PTO payout + bonus). */
  amount: number;
  /** Wages already paid this calendar year, before this payment. */
  ytdWages?: number | null;
  /** Supplemental wages already paid this calendar year, before this payment. */
  ytdSupplemental?: number | null;
  /** Calendar year the payment is made. */
  paymentYear?: number | null;
};

export type WithholdingResult = {
  federal: number;
  socialSecurity: number;
  medicare: number;
  /** Gross minus the three estimates above (state not estimated). */
  net: number;
  yearUsed: number;
  /** "Uses 2026 IRS figures; 2027 figures pending." when the payment year isn't loaded yet. */
  pendingNote: string | null;
  provenance: Provenance;
};

const round = (n: number) => Math.round(n * 100) / 100;

export function estimateWithholding(inputs: WithholdingInputs): WithholdingResult {
  const amount = Math.max(0, inputs.amount);
  const ytdWages = Math.max(0, inputs.ytdWages ?? 0);
  const ytdSupp = Math.max(0, inputs.ytdSupplemental ?? 0);
  const { year, params, isFallback } = taxYear(inputs.paymentYear);
  const w = params.withholding;

  // Federal = 22% × min(amount, max(0, 1M − YTD supplemental)) + 37% × the remainder.
  const atFlatRate = Math.min(amount, Math.max(0, w.supplementalMandatoryThreshold - ytdSupp));
  const federal = w.supplementalRate * atFlatRate + w.supplementalMandatoryRate * (amount - atFlatRate);
  // Social Security = 6.2% × min(amount, max(0, wage base − YTD wages)).
  const socialSecurity = w.socialSecurityRate * Math.min(amount, Math.max(0, w.socialSecurityWageBase - ytdWages));
  // Medicare = 1.45% × amount + 0.9% × max(0, YTD wages + amount − max(200,000, YTD wages)).
  const medicare =
    w.medicareRate * amount +
    w.additionalMedicareRate * Math.max(0, ytdWages + amount - Math.max(w.additionalMedicareThreshold, ytdWages));

  return {
    federal: round(federal),
    socialSecurity: round(socialSecurity),
    medicare: round(medicare),
    net: round(amount - federal - socialSecurity - medicare),
    yearUsed: year,
    pendingNote: isFallback && inputs.paymentYear ? `Uses ${year} IRS figures; ${inputs.paymentYear} figures pending.` : null,
    provenance: toProvenance(w),
  };
}
