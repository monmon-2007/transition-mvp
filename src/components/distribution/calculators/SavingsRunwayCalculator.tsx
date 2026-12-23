"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoneyField, NumberField, StateField } from "@/components/rules/fields";
import { FieldGrid, SourceNote } from "@/components/rules/RuleCard";
import { UI_BENEFITS_SOURCE, maxWbaText, uiMaxSource, uiRow, uiStateName } from "@/lib/rules/unemployment";
import { useBrowserToday } from "./client-kit";
import { monthsText, runsOutMonth, runwayMonths, runwayScenarios } from "./savingsRunway";

type Money = number | null;

export function SavingsRunwayCalculator() {
  const [savings, setSavings] = useState<Money>(null);
  const [spending, setSpending] = useState<Money>(null);
  const [severance, setSeverance] = useState<Money>(null);
  const [otherIncome, setOtherIncome] = useState<Money>(null);
  const [state, setState] = useState<string | null>(null);
  const [weeklyBenefit, setWeeklyBenefit] = useState<Money>(null);
  const [weeks, setWeeks] = useState<number | null>(null);
  const today = useBrowserToday();

  const row = uiRow(state);
  const benefitWeeks = weeks ?? row?.weeks[1] ?? null;
  const input =
    savings !== null && spending !== null && spending > 0
      ? { savings, monthlySpending: spending, severance, otherMonthlyIncome: otherIncome, weeklyBenefit, benefitWeeks }
      : null;
  const months = input ? runwayMonths(input) : null;
  const until = input && today ? runsOutMonth(months, today) : null;

  return (
    // ph-no-capture: analytics never records these inputs or results.
    <Card className="ph-no-capture">
      <CardHeader>
        <CardTitle className="text-base">Your savings runway</CardTitle>
        <CardDescription>Only savings and monthly spending are needed. Estimates are fine.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <FieldGrid>
          <MoneyField label="Savings you can use now" hint="Cash you'd actually spend. Leave out retirement accounts." value={savings} onChange={setSavings} />
          <MoneyField label="Monthly spending" hint="Include health coverage, which you may now pay in full." value={spending} onChange={setSpending} />
          <MoneyField label="Severance still to come, after taxes" hint="Optional. We don't estimate the tax." value={severance} onChange={setSeverance} />
          <MoneyField label="Other monthly income" hint="Optional. A partner's take-home pay, for example." value={otherIncome} onChange={setOtherIncome} />
          <StateField hint="Optional. Shows your state's unemployment maximum." include={["PR", "VI"]} value={state} onChange={setState} />
          <MoneyField
            label="Weekly unemployment benefit"
            hint={row ? `${uiStateName(state!)} pays up to ${maxWbaText(row)}. Your state decides your amount.` : "Optional. Your state's website can estimate it."}
            value={weeklyBenefit}
            onChange={setWeeklyBenefit}
          />
          {weeklyBenefit !== null && weeklyBenefit > 0 && (
            <NumberField
              label="Weeks you expect to receive it"
              hint={row ? `Blank uses ${uiStateName(state!)}'s maximum of ${row.weeks[1]} weeks.` : "Choose a state above, or enter a number here to count this income."}
              value={weeks}
              onChange={setWeeks}
              placeholder={row ? String(row.weeks[1]) : undefined}
            />
          )}
        </FieldGrid>

        <div aria-live="polite">
          {input ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-secondary px-5 py-4">
                <p className="text-sm text-secondary-foreground">Your money lasts</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground">{monthsText(months)}</p>
                <p className="mt-1 text-sm text-secondary-foreground">
                  {months === null
                    ? "The income you entered covers your spending."
                    : until
                      ? `Until about ${until}, if nothing changes.`
                      : "If nothing changes."}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-foreground">What would change it</h3>
                <dl className="mt-2 divide-y divide-border rounded-lg border border-border text-sm">
                  {runwayScenarios(input).map((s) => (
                    <div key={s.label} className="flex flex-wrap justify-between gap-x-4 px-4 py-2.5">
                      <dt className="text-muted-foreground">{s.label}</dt>
                      <dd className="font-medium tabular-nums text-foreground">{monthsText(s.months)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enter your savings and monthly spending to see how long the money lasts.</p>
          )}
        </div>

        {row && <SourceNote source={uiMaxSource(state) ?? UI_BENEFITS_SOURCE} prefix="Unemployment maximum" />}
      </CardContent>
    </Card>
  );
}
