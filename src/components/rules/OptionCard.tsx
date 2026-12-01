"use client";

import { Plus, Trash2 } from "lucide-react";
import { formatLongDate } from "@/lib/deadlines/dates";
import { ISO_RULE_COPY, OPTION_PLAN_COPY, RULES_LAST_CHECKED, SOURCES } from "@/lib/deadlines";
import { analyzeGrants, type OptionGrant, type PlanPeriodUnit } from "@/lib/rules/options";
import { longDate, usd, usdPrecise } from "@/lib/rules/format";
import { taxYear } from "@/lib/rules/tax";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ChoiceField, DateField, MoneyField, NumberField } from "./fields";
import { FieldGrid, ResultBox, RuleCard, SourceNote } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

const KIND_LABEL = { iso: "ISO", nso: "NSO", unsure: "Not sure" } as const;

function newGrant(): OptionGrant {
  return { id: Math.random().toString(36).slice(2, 10), kind: "unsure", vestedShares: null, strike: null };
}

function periodText(g: OptionGrant): string | null {
  if (!g.period) return null;
  const unit = g.period.amount === 1 ? g.period.unit.replace(/s$/, "") : g.period.unit;
  return `${g.period.amount} ${unit}`;
}

/** Edge 13: arithmetic and dates only. Never a recommendation or a valuation. */
export function OptionCard({ plan, update, separation }: PlanCardProps) {
  const grants = plan.optionGrants ?? [];
  const setGrant = (id: string, patch: Partial<OptionGrant>) =>
    update({ optionGrants: grants.map((g) => (g.id === id ? { ...g, ...patch } : g)) });
  const analysis = separation && grants.length ? analyzeGrants(grants, separation) : null;
  const amt = taxYear(2026).params.amt;

  return (
    <RuleCard id="options" title="Your option numbers (estimate)" description="Cost to exercise, your plan's deadline and the ISO tax date, from what you enter.">
      {grants.map((g, index) => (
        <fieldset key={g.id} className="space-y-3 rounded-md border border-border p-3">
          <div className="flex items-center justify-between gap-2">
            <legend className="text-sm font-medium text-foreground">Grant {index + 1}</legend>
            <Button type="button" variant="ghost" size="sm" onClick={() => update({ optionGrants: grants.filter((x) => x.id !== g.id) })}>
              <Trash2 aria-hidden /> Remove
            </Button>
          </div>
          <FieldGrid>
            <ChoiceField
              label="Type"
              value={g.kind}
              onChange={(v) => setGrant(g.id, { kind: v ?? "unsure" })}
              options={[
                { value: "iso", label: "ISO (incentive stock option)" },
                { value: "nso", label: "NSO (nonqualified stock option)" },
                { value: "unsure", label: "Not sure" },
              ]}
            />
            <NumberField label="Vested shares" value={g.vestedShares} onChange={(v) => setGrant(g.id, { vestedShares: v })} />
            <MoneyField label="Strike price per share" value={g.strike} onChange={(v) => setGrant(g.id, { strike: v })} />
            <MoneyField label="Value per share (optional)" hint="Only if you have a figure, e.g. the latest 409A value." value={g.value} onChange={(v) => setGrant(g.id, { value: v })} />
            {typeof g.value === "number" && (
              <DateField label="That value is as of" value={g.valueAsOf} onChange={(v) => setGrant(g.id, { valueAsOf: v })} />
            )}
            <NumberField
              label="Exercise period after leaving"
              hint="From your grant documents. Leave blank if you don't know."
              value={g.period?.amount ?? null}
              onChange={(v) => setGrant(g.id, { period: v ? { amount: v, unit: g.period?.unit ?? "days" } : null })}
            />
            {g.period && (
              <ChoiceField
                label="Unit, as your document writes it"
                value={g.period.unit}
                onChange={(v) => setGrant(g.id, { period: { amount: g.period!.amount, unit: (v ?? "days") as PlanPeriodUnit } })}
                options={[
                  { value: "days", label: "Days" },
                  { value: "months", label: "Months" },
                  { value: "years", label: "Years" },
                ]}
              />
            )}
            {g.period && (
              <Field label="Where it says so (optional)" hint='For example "Stock option agreement, Section 6(b)".'>
                <Input value={g.periodSource ?? ""} onChange={(e) => setGrant(g.id, { periodSource: e.target.value || null })} />
              </Field>
            )}
          </FieldGrid>
        </fieldset>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => update({ optionGrants: [...grants, newGrant()] })}>
        <Plus aria-hidden /> Add a grant
      </Button>

      {!separation && grants.length > 0 && <p className="text-muted-foreground">Add your last day of work to see the dates.</p>}

      {analysis && (
        <ResultBox className="space-y-4">
          {analysis.totalCost !== null && analysis.grants.length > 1 && (
            <p className="font-medium">Cost to exercise all your vested options: {usd(analysis.totalCost)}</p>
          )}
          {analysis.grants.map((r, index) => (
            <div key={r.grant.id} className="space-y-2">
              {analysis.grants.length > 1 && (
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Grant {index + 1} ({KIND_LABEL[r.grant.kind]})
                </p>
              )}
              {r.cost !== null && (
                <div>
                  <p className="font-medium">Cost to exercise your vested options: {usd(r.cost)}</p>
                  <p className="text-muted-foreground">
                    = {r.grant.vestedShares!.toLocaleString("en-US")} vested shares × {usdPrecise(r.grant.strike!)} strike price (from what you entered)
                  </p>
                  <p className="text-muted-foreground">
                    This is the purchase price only. It does not include any taxes that exercising may trigger. Ask your company whether any
                    tax withholding is collected when you exercise.
                  </p>
                </div>
              )}
              <div>
                <p className="font-medium">Plan exercise deadline: {formatLongDate(r.planDate)}</p>
                <p className="text-muted-foreground">
                  Source:{" "}
                  {r.planEstimated
                    ? "a 90-day estimate. Your plan may differ; check your grant documents."
                    : `${r.grant.periodSource ?? "your grant documents"} (${periodText(r.grant)} after your last day, as you entered it).`}
                </p>
                <p className="text-muted-foreground">{OPTION_PLAN_COPY}</p>
              </div>
              {r.isoDate && (
                <div>
                  <p className="font-medium">ISO tax-treatment date: on or before {formatLongDate(r.isoDate)}</p>
                  <p className="text-muted-foreground">{ISO_RULE_COPY}</p>
                  <p className="text-muted-foreground">
                    {r.planVsIso === "plan_later"
                      ? `Your plan deadline is later, so ISOs exercised after ${formatLongDate(r.isoDate)} are generally taxed like NSOs.`
                      : "Your plan deadline comes first, so the plan date controls."}
                  </p>
                </div>
              )}
              {r.spread !== null && (
                <div>
                  <p className="font-medium">Paper spread at the value you entered: {usd(r.spread)}</p>
                  <p className="text-muted-foreground">
                    = ({usdPrecise(r.grant.value!)} value per share − {usdPrecise(r.grant.strike!)} strike) × {r.grant.vestedShares!.toLocaleString("en-US")} shares,
                    using the value you entered{r.grant.valueAsOf ? ` (as of ${longDate(r.grant.valueAsOf)})` : ""}. This is not a prediction of what your shares are or
                    will be worth.
                  </p>
                  {r.underwater && <p>The strike price is higher than the value you entered for this grant.</p>}
                </div>
              )}
            </div>
          ))}

          <div className="space-y-1">
            <p className="font-medium">How this spread is generally taxed</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>
                ISOs: The spread usually isn&apos;t regular income when you exercise, but it counts toward the alternative minimum tax (AMT).
                That can mean tax is due for the year you exercise, even if you don&apos;t sell. (IRS Topic 427; Form 6251 instructions.)
              </li>
              <li>NSOs: The spread is generally taxed as ordinary income in the year you exercise. (IRS Topic 427.)</li>
              <li>
                Some ISOs are treated as NSOs if more than $100,000 of ISOs (valued at grant) first became exercisable in one year. Your equity
                portal may show how your options are split.
              </li>
            </ul>
          </div>
          <p className="text-muted-foreground">
            For reference: The 2026 AMT exemption is {usd(amt.exemptionSingle)} (single) or {usd(amt.exemptionJoint)} (married filing jointly),
            and it starts phasing out at {usd(amt.phaseoutSingle)} / {usd(amt.phaseoutJoint)} (IRS). Whether you owe AMT depends on your whole tax
            return.
          </p>
        </ResultBox>
      )}

      <p className="text-xs text-muted-foreground">Not covered here: early exercise and 83(b) elections, 83(i), state AMT, and the AMT credit.</p>
      <p className="text-xs text-muted-foreground">
        NovaPivots shows arithmetic and general rules. It does not tell you whether to exercise, how many shares, or when, and it does not
        estimate what your shares are worth. A CPA, enrolled agent or tax attorney can tell you how this applies to you. Rules last verified:{" "}
        {longDate(RULES_LAST_CHECKED)}.
      </p>
      <SourceNote source={SOURCES.iso} />
    </RuleCard>
  );
}
