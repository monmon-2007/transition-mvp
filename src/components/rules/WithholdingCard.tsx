"use client";

import { parseDate } from "@/lib/deadlines/dates";
import { usd } from "@/lib/rules/format";
import { estimateWithholding } from "@/lib/rules/withholding";
import { DateField, MoneyField } from "./fields";
import { FieldGrid, ResultBox, RuleCard, SourceNote } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

/** Edge 23: withholding on severance, so 22% isn't mistaken for the tax. */
export function WithholdingCard({ plan, update }: PlanCardProps) {
  const gross = (plan.severanceGross ?? 0) + (plan.bonus ?? 0);
  const paymentYear = parseDate(plan.severanceFirstPaymentDate)?.getUTCFullYear() ?? null;
  const r = gross > 0 ? estimateWithholding({ amount: gross, ytdWages: plan.ytdWages, ytdSupplemental: plan.ytdSupplemental, paymentYear }) : null;

  return (
    <RuleCard id="withholding" title="Withholding on your severance" description="What's typically taken out of a severance check, so you can plan around the deposit.">
      <FieldGrid>
        <MoneyField label="Gross severance" value={plan.severanceGross} onChange={(v) => update({ severanceGross: v })} />
        <MoneyField label="Bonus paid at the same time (optional)" value={plan.bonus} onChange={(v) => update({ bonus: v })} />
        <MoneyField label="Wages already paid this year" hint="From your last pay stub, before this payment." value={plan.ytdWages} onChange={(v) => update({ ytdWages: v })} />
        <MoneyField label="Bonuses and other supplemental pay already this year" hint="Optional." value={plan.ytdSupplemental} onChange={(v) => update({ ytdSupplemental: v })} />
        <DateField label="When the severance is paid" hint="Optional; sets which year's IRS figures apply." value={plan.severanceFirstPaymentDate} onChange={(v) => update({ severanceFirstPaymentDate: v })} />
      </FieldGrid>

      {r && (
        <ResultBox>
          <p>
            Employers commonly withhold federal income tax on severance at a flat 22% (37% on supplemental wages above $1 million in a year), per
            IRS Publication 15 (2026). Estimated withholding: federal {usd(r.federal)}, Social Security {usd(r.socialSecurity)}, Medicare{" "}
            {usd(r.medicare)}. State withholding: not estimated yet. Estimated deposit: {usd(r.net)}. This is withholding, not your final tax. Your
            actual tax is figured on your return, and you may owe more or get a refund.
          </p>
          {r.pendingNote && <p className="text-muted-foreground">{r.pendingNote}</p>}
          <p className="text-xs text-muted-foreground">
            Some employers use a different method (the aggregate method), pay severance in installments, or take 401(k) deferrals from it, which
            changes these figures.
          </p>
        </ResultBox>
      )}
      <SourceNote source={estimateWithholding({ amount: 0 }).provenance} />
    </RuleCard>
  );
}
