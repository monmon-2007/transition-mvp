"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoneyField, NumberField } from "@/components/rules/fields";
import { ExternalTextLink, FieldGrid, ResultBox } from "@/components/rules/RuleCard";
import { longDate, usd } from "@/lib/rules/format";
import { checkTaxCreditIncome, compareCoverageCost, TAX_CREDIT_LIMITS, type CostPair } from "./coverageCost";

type Num = number | null;

export function CoverageCostCalculator() {
  const [cobra, setCobra] = useState<Num>(null);
  const [marketplace, setMarketplace] = useState<Num>(null);
  const [months, setMonths] = useState<Num>(null);
  const [cobraMax, setCobraMax] = useState<Num>(null);
  const [cobraPaid, setCobraPaid] = useState<Num>(null);
  const [marketplaceMax, setMarketplaceMax] = useState<Num>(null);
  const [household, setHousehold] = useState<Num>(null);
  const [income, setIncome] = useState<Num>(null);

  const monthsOk = months !== null && months >= 1 && months <= 12;
  const result =
    cobra !== null && marketplace !== null && monthsOk
      ? compareCoverageCost({
          cobraMonthly: cobra,
          marketplaceMonthly: marketplace,
          months,
          cobraOutOfPocketMax: cobraMax,
          cobraPaidSoFar: cobraPaid,
          marketplaceOutOfPocketMax: marketplaceMax,
        })
      : null;
  const credit = household !== null && household >= 1 && income !== null ? checkTaxCreditIncome(household, income) : null;
  const people = household !== null ? Math.max(1, Math.round(household)) : 1;

  return (
    // ph-no-capture: analytics never records these inputs or results.
    <div className="ph-no-capture space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Compare the cost</CardTitle>
          <CardDescription>
            Your COBRA price is on the election notice. For Marketplace prices,{" "}
            <ExternalTextLink href="https://www.healthcare.gov/see-plans/">see plans on HealthCare.gov</ExternalTextLink>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <FieldGrid>
            <MoneyField label="COBRA price per month" value={cobra} onChange={setCobra} />
            <MoneyField label="Marketplace price per month" hint="After any tax credit." value={marketplace} onChange={setMarketplace} />
            <NumberField label="Months you need, 1 to 12" hint="Count only to the end of the plan year, often December 31. Both plans start over after that." value={months} onChange={setMonths} />
          </FieldGrid>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-foreground">If you expect a lot of care (optional)</legend>
            <FieldGrid>
              <MoneyField label="Your current plan's out-of-pocket maximum" value={cobraMax} onChange={setCobraMax} />
              <MoneyField label="Already paid toward it this plan year" value={cobraPaid} onChange={setCobraPaid} />
              <MoneyField label="Marketplace plan's out-of-pocket maximum" value={marketplaceMax} onChange={setMarketplaceMax} />
            </FieldGrid>
          </fieldset>

          <div aria-live="polite" className="space-y-3">
            {result ? (
              <>
                <Comparison title={`Premiums for ${months} ${months === 1 ? "month" : "months"}`} pair={result.premiums} />
                {result.highCare && <Comparison title="Premiums plus the most you'd pay for covered in-network care" pair={result.highCare} />}
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Cost is only part of it: check that your doctors and medicines are covered. This adds up the prices you entered; it isn&apos;t a recommendation.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {months !== null && !monthsOk ? "Enter a number of months from 1 to 12." : "Enter both monthly prices and the number of months to compare them."}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Is your income under the tax credit limit?</CardTitle>
          <CardDescription>For {TAX_CREDIT_LIMITS.coverageYear} coverage. Severance counts, so check before you rely on a credit.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <FieldGrid>
            <NumberField label="People in your tax household" hint="You, a spouse and dependents on your tax return." value={household} onChange={setHousehold} />
            <MoneyField
              label={`Household income you expect in ${TAX_CREDIT_LIMITS.coverageYear}`}
              hint="Include severance, unemployment and a new job."
              value={income}
              onChange={setIncome}
            />
          </FieldGrid>
          <div aria-live="polite">
            {credit && income !== null && (
              <ResultBox>
                <p>
                  {credit.status === "above" &&
                    `${usd(income)} is above the ${usd(credit.limit)} limit for a household of ${people}, so the credit would be $0. You can still buy a Marketplace plan at full price.`}
                  {credit.status === "within" &&
                    `${usd(income)} is within the ${usd(credit.floor)} to ${usd(credit.limit)} range for a household of ${people}. Other rules apply too, such as not being enrolled in COBRA. HealthCare.gov works out the amount.`}
                  {credit.status === "below" &&
                    `${usd(income)} is below ${usd(credit.floor)}, where the credit generally starts for a household of ${people}. The Marketplace application also checks for Medicaid and CHIP.`}
                </p>
                <p className="text-muted-foreground">
                  If your income ends up higher than you estimated, you repay the extra credit at tax time. There&apos;s no longer a cap on that amount.
                </p>
              </ResultBox>
            )}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Limits for the 48 contiguous states and D.C.; Alaska and Hawaii are higher. Sources:{" "}
            <ExternalTextLink href={TAX_CREDIT_LIMITS.sources.statute.url}>{TAX_CREDIT_LIMITS.sources.statute.label}</ExternalTextLink>,{" "}
            <ExternalTextLink href={TAX_CREDIT_LIMITS.sources.guidelines.url}>{TAX_CREDIT_LIMITS.sources.guidelines.label}</ExternalTextLink> and the{" "}
            <ExternalTextLink href={TAX_CREDIT_LIMITS.sources.irs.url}>IRS</ExternalTextLink>. Last checked {longDate(TAX_CREDIT_LIMITS.verifiedOn)}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Comparison({ title, pair }: { title: string; pair: CostPair }) {
  const diff = Math.round(pair.cobra) - Math.round(pair.marketplace);
  return (
    <div className="rounded-lg border border-border p-4">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-4">
        {[
          ["COBRA", pair.cobra],
          ["Marketplace", pair.marketplace],
        ].map(([label, amount]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-foreground">{usd(amount as number)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-foreground">
        {diff === 0 ? "They cost the same." : `${diff > 0 ? "COBRA" : "Marketplace"} costs ${usd(Math.abs(diff))} more.`}
      </p>
    </div>
  );
}
