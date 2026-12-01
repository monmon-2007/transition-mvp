"use client";

import { parseDate } from "@/lib/deadlines/dates";
import { computeFinalPay, finalPayCopy, finalPayInputsFor } from "@/lib/rules/finalPay";
import { computePto, hourlyFromSalary } from "@/lib/rules/pto";
import { uiRow, vacationLine } from "@/lib/rules/unemployment";
import { DateField, MoneyField, NumberField, StateField, YesNoField } from "./fields";
import { ExternalTextLink, FieldGrid, ResultBox, RuleCard, SourceNote } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

/** Edges 21 and 24: when the final paycheck is due, and what the state says about unused vacation. */
export function PayCard({ plan, update, separation }: PlanCardProps) {
  const state = plan.workState ?? null;
  const needs = state ? finalPayInputsFor(state) : [];
  const finalPay = state && separation
    ? computeFinalPay(state, {
        lastDay: separation,
        nextPayday: parseDate(plan.nextPayday),
        payPeriodEnd: parseDate(plan.payPeriodEnd),
        demandDate: parseDate(plan.wageDemandDate),
      })
    : null;
  const copy = finalPay ? finalPayCopy(finalPay) : null;
  const hourly = plan.annualSalary ? hourlyFromSalary(plan.annualSalary) : null;
  const pto = state ? computePto(state, { hours: plan.ptoHours ?? null, hourlyRate: hourly }) : null;
  const ui = state ? uiRow(state) : null;

  return (
    <RuleCard id="final-pay" title="Your final paycheck and unused vacation" description="Laid off or let go? These are your state's rules for the last paycheck.">
      <FieldGrid>
        <StateField value={state} onChange={(v) => update({ workState: v })} hint="Where the work was performed. Remote? Use the state you worked from." />
        {needs.includes("nextPayday") && (
          <DateField label="Your employer's next regular payday" value={plan.nextPayday} onChange={(v) => update({ nextPayday: v })} />
        )}
        {needs.includes("payPeriodEnd") && (
          <DateField label="Last day of the pay period you were in" value={plan.payPeriodEnd} onChange={(v) => update({ payPeriodEnd: v })} />
        )}
        {needs.includes("demandDate") && (
          <DateField label="Date you asked in writing for your final pay" hint="Optional." value={plan.wageDemandDate} onChange={(v) => update({ wageDemandDate: v })} />
        )}
        <NumberField label="Unused vacation or PTO, in hours" hint="Optional." value={plan.ptoHours} onChange={(v) => update({ ptoHours: v })} />
        <MoneyField label="Annual salary" hint="Optional; used to estimate a payout (salary ÷ 2,080 hours)." value={plan.annualSalary} onChange={(v) => update({ annualSalary: v })} />
        {pto && pto.status !== "mandatory" && (
          <YesNoField
            label="Does your employer's written policy pay out unused PTO?"
            value={plan.ptoPaidOutPerPolicy}
            onChange={(v) => update({ ptoPaidOutPerPolicy: v })}
          />
        )}
      </FieldGrid>

      {!separation && state && <p className="text-muted-foreground">Add your last day of work to see your date.</p>}

      {finalPay && copy && (
        <ResultBox>
          <p>
            {copy.lead}
            {copy.vacation ? ` ${copy.vacation}` : ""} {copy.source} {copy.contactPrefix}{" "}
            <ExternalTextLink href={finalPay.wageClaim.url}>{finalPay.wageClaim.label}</ExternalTextLink>.
            {copy.penalty ? ` ${copy.penalty}` : ""}
          </p>
          {finalPay.note && <p className="text-muted-foreground">{finalPay.note}</p>}
          <p className="text-xs text-muted-foreground">
            No extra days are added for weekends or holidays unless the rule says so. Commissions and bonuses can follow different rules.
          </p>
        </ResultBox>
      )}
      {finalPay && <SourceNote source={finalPay.provenance} />}

      {pto && (
        <ResultBox>
          {pto.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {ui && <p className="text-muted-foreground">{vacationLine(ui)} (DOL summary as of January 2023.)</p>}
        </ResultBox>
      )}
      {pto && <SourceNote source={pto.provenance} />}
    </RuleCard>
  );
}
