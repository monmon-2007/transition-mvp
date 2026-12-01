"use client";

import type { PlanInputs } from "@/lib/planInputs";
import { HealthMoneyFacts } from "./HealthMoneyFacts";
import { LoanOffsetCard } from "./LoanOffsetCard";
import { MoneyLedger } from "./MoneyLedger";
import { OptionCard } from "./OptionCard";
import { PayCard } from "./PayCard";
import { RsuCard } from "./RsuCard";
import { VisaGraceCard } from "./VisaGraceCard";
import { WarnScreener } from "./WarnScreener";
import { WithholdingCard } from "./WithholdingCard";

const GRACE_PERIOD_VISA = /\b(h-?1b1?|l-?1[ab]?|o-?1[ab]?|e-?[123]|tn)\b/i;

/** Which situation cards apply, from what the user has told us. */
export function applicableCards(plan: PlanInputs, base: { equityType?: string | null; visaType?: string | null; groupLayoff?: boolean | null } = {}) {
  const equity = `${plan.equityType ?? ""} ${base.equityType ?? ""}`;
  const visa = `${plan.visaType ?? ""} ${base.visaType ?? ""}`;
  return {
    options: /option|iso|nso/i.test(equity) || (plan.optionGrants?.length ?? 0) > 0,
    rsus: /rsu/i.test(equity) || (plan.rsuVests?.length ?? 0) > 0,
    warn: (plan.groupLayoff ?? base.groupLayoff) === true,
    visa: GRACE_PERIOD_VISA.test(visa),
  };
}

type Props = { plan: PlanInputs; update: (patch: Partial<PlanInputs>) => void; separation: Date | null };

/** The free rule cards for a deadline plan: pay, 401(k) loan, equity, WARN, visa. */
export function SituationCards({ plan, update, separation, base }: Props & { base?: Parameters<typeof applicableCards>[1] }) {
  const show = applicableCards(plan, base);
  const props = { plan, update, separation };
  return (
    <div className="space-y-6">
      <PayCard {...props} />
      <LoanOffsetCard {...props} />
      {show.options && <OptionCard {...props} />}
      {show.rsus && <RsuCard {...props} />}
      {show.warn && <WarnScreener {...props} />}
      {show.visa && <VisaGraceCard {...props} />}
    </div>
  );
}

/** The money cards: withholding, health money, and the ledger. */
export function MoneyCards({ plan, update, separation }: Props) {
  const props = { plan, update, separation };
  return (
    <div className="space-y-6">
      <WithholdingCard {...props} />
      <HealthMoneyFacts {...props} />
      <MoneyLedger {...props} />
    </div>
  );
}
