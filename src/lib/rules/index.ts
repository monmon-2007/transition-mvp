export * from "./provenance";
export * from "./format";
export * from "./finalPay";
export * from "./pto";
export * from "./unemployment";
export * from "./warn";
export * from "./tax";
export * from "./withholding";
export * from "./options";
export * from "./rsu";
export * from "./loanOffset";
export * from "./ledger";

import { finalPayVerifiedDates } from "./finalPay";
import { ptoVerifiedDates } from "./pto";
import { taxVerifiedDates } from "./tax";
import { UI_BENEFITS_SOURCE, UI_FLAGS_SOURCE } from "./unemployment";
import { warnVerifiedDates } from "./warn";

/** Every verifiedOn date across the data tables, for the site-wide "rules last checked" date. */
export function dataVerifiedDates(): string[] {
  return [
    ...finalPayVerifiedDates(),
    ...ptoVerifiedDates(),
    ...warnVerifiedDates(),
    ...taxVerifiedDates(),
    UI_BENEFITS_SOURCE.verifiedOn,
    UI_FLAGS_SOURCE.verifiedOn,
  ];
}
