/**
 * The money ledger (edge 27): three labeled columns and never a blended total, because
 * they mix cash you'll receive, benefits that need action, and money at stake only if a
 * deadline is missed or a law applies.
 */

import { formatLongDate } from "@/lib/deadlines/dates";

export type LedgerLine = {
  id: string;
  label: string;
  amount: number;
  /** The assumption behind the number, always labeled an estimate. */
  detail: string;
  source: string;
  flag?: string;
};

export type Ledger = {
  comingToYou: LedgerLine[];
  benefitsToClaim: LedgerLine[];
  atRisk: LedgerLine[];
};

export const LEDGER_FOOTER = "Estimates for planning based on what you entered; not tax, legal or financial advice.";

export const LEDGER_COLUMNS = {
  comingToYou: "Coming to you",
  benefitsToClaim: "Benefits you can claim (need action)",
  atRisk: "At risk if a deadline is missed",
} as const;

export type LedgerInputs = {
  netSeverance?: { gross: number; net: number; pendingNote: string | null } | null;
  ptoPayout?: { amount: number; basis: string } | null;
  unemployment?: { weekly: number; weeks: number; stateName: string; flag?: string | null } | null;
  healthFsa?: { balance: number; coverageEnd: Date | null } | null;
  loanOffset?: { amount: number; dueDate: Date } | null;
  coverageDifference?: { monthly: number; months: number } | null;
  njSeverance?: { amount: number } | null;
  warnUpperBound?: { amount: number; lawName: string } | null;
};

export function buildLedger(i: LedgerInputs): Ledger {
  const ledger: Ledger = { comingToYou: [], benefitsToClaim: [], atRisk: [] };

  if (i.netSeverance && i.netSeverance.gross > 0) {
    ledger.comingToYou.push({
      id: "net-severance",
      label: "Severance after estimated withholding",
      amount: i.netSeverance.net,
      detail: `Estimate: gross you entered minus estimated federal, Social Security and Medicare withholding; state withholding not estimated.${i.netSeverance.pendingNote ? ` ${i.netSeverance.pendingNote}` : ""}`,
      source: "IRS Publication 15",
    });
  }
  if (i.ptoPayout && i.ptoPayout.amount > 0) {
    ledger.comingToYou.push({
      id: "pto-payout",
      label: "Vacation/PTO payout",
      amount: i.ptoPayout.amount,
      detail: `Estimate: hours × your final hourly rate. ${i.ptoPayout.basis}`,
      source: "Your state's rule and your employer's policy",
    });
  }
  if (i.unemployment && i.unemployment.weekly > 0 && i.unemployment.weeks > 0) {
    ledger.benefitsToClaim.push({
      id: "unemployment",
      label: `Unemployment potential (${i.unemployment.stateName})`,
      amount: Math.round(i.unemployment.weekly * i.unemployment.weeks),
      detail: `Estimate: weekly estimate × ${i.unemployment.weeks} weeks, if you qualify. The state decides eligibility.`,
      source: "DOL, Significant Provisions, July 2026",
      flag: i.unemployment.flag ?? undefined,
    });
  }
  if (i.healthFsa && i.healthFsa.balance > 0) {
    ledger.benefitsToClaim.push({
      id: "health-fsa",
      label: "Health FSA balance",
      amount: i.healthFsa.balance,
      detail: `Estimate: your annual election minus what's been reimbursed, for eligible expenses before ${i.healthFsa.coverageEnd ? formatLongDate(i.healthFsa.coverageEnd) : "coverage ends"}.`,
      source: "IRS Publication 969; your plan",
    });
  }
  if (i.loanOffset && i.loanOffset.amount > 0) {
    ledger.atRisk.push({
      id: "loan-offset",
      label: "401(k) loan offset",
      amount: i.loanOffset.amount,
      detail: `Generally taxable if not rolled over by ${formatLongDate(i.loanOffset.dueDate)}.`,
      source: "IRS, Plan loan offsets",
    });
  }
  if (i.coverageDifference && i.coverageDifference.monthly > 0 && i.coverageDifference.months > 0) {
    ledger.atRisk.push({
      id: "coverage-difference",
      label: "COBRA vs. Marketplace monthly difference",
      amount: Math.round(i.coverageDifference.monthly * i.coverageDifference.months),
      detail: `Estimate: the monthly difference you saw × ${i.coverageDifference.months} months, if you enroll before the Marketplace window closes.`,
      source: "HealthCare.gov; your COBRA notice",
    });
  }
  if (i.njSeverance && i.njSeverance.amount > 0) {
    ledger.atRisk.push({
      id: "nj-severance",
      label: "New Jersey statutory severance",
      amount: i.njSeverance.amount,
      detail: "Only if the law applies, from the thresholds you entered. An employment lawyer can tell you if it does.",
      source: "N.J.S.A. 34:21-2",
      flag: "only if the law applies",
    });
  }
  if (i.warnUpperBound && i.warnUpperBound.amount > 0) {
    ledger.atRisk.push({
      id: "warn-shortfall",
      label: `WARN notice shortfall (${i.warnUpperBound.lawName} law), upper bound`,
      amount: i.warnUpperBound.amount,
      detail: "Upper bound if covered: shortfall days (up to 60) × your daily pay, before any reduction for pay you received for that period. An employment lawyer can tell you if the law applies.",
      source: "29 U.S.C. 2104",
      flag: "only if the law applies",
    });
  }
  return ledger;
}
