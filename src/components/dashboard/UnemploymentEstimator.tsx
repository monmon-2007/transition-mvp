"use client";

import React, { useState } from "react";
import { Check, Landmark, Plus } from "lucide-react";
import { estimateUnemployment, STATE_OPTIONS } from "@/lib/unemploymentData";
import { severanceWeeksAffected, UI_BENEFITS_SOURCE, UI_FLAGS_SOURCE, uiMaxSource, uiRow, uiSeveranceSource, uiSummary } from "@/lib/rules/unemployment";
import { usd } from "@/lib/rules/format";
import type { PlanInputs } from "@/lib/planInputs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { MoneyField, NativeSelect } from "@/components/rules/fields";
import { ExternalTextLink, FieldGrid, ResultBox, SourceNote } from "@/components/rules/RuleCard";

/**
 * Edge 10: DOL's maximums, waiting week and how severance, notice pay and vacation pay
 * are treated, so "severance means I can't file" never goes unchallenged.
 */
export default function UnemploymentEstimator({
  plan,
  update,
  onAddToRunway,
}: {
  plan: PlanInputs;
  update: (patch: Partial<PlanInputs>) => void;
  onAddToRunway?: (monthlyAmount: number, weeks: number) => void;
}) {
  const [added, setAdded] = useState(false);
  const state = plan.workState ?? "";
  const estimate = state ? estimateUnemployment(state, plan.annualSalary ?? null) : null;
  const summary = state ? uiSummary(state) : null;
  const row = state ? uiRow(state) : null;
  const maxSource = uiMaxSource(state);
  const severanceSource = uiSeveranceSource(state);
  const affected = row
    ? severanceWeeksAffected(row, { severance: plan.severanceGross ?? null, weeklyWage: plan.annualSalary ? plan.annualSalary / 52 : null })
    : null;

  return (
    <Card id="unemployment">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <Landmark className="size-4 text-primary" aria-hidden />
          <CardTitle className="text-base">Unemployment benefits</CardTitle>
        </div>
        <CardDescription>Your state&apos;s maximums, waiting week, and how severance is treated, from the U.S. Department of Labor.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <FieldGrid>
          <Field label="State where you worked">
            <NativeSelect value={state} onChange={(e) => { update({ workState: e.target.value || null }); setAdded(false); }}>
              <option value="">Choose a state…</option>
              {STATE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </NativeSelect>
          </Field>
          <MoneyField label="Prior annual salary" value={plan.annualSalary} onChange={(v) => { update({ annualSalary: v }); setAdded(false); }} />
          <MoneyField label="Severance amount (optional)" hint="Some states use it to delay or reduce benefits." value={plan.severanceGross} onChange={(v) => update({ severanceGross: v })} />
        </FieldGrid>

        {estimate && (
          <div className="grid grid-cols-3 gap-3">
            <Tile label="Weekly" value={estimate.weeklyBenefit !== null ? usd(estimate.weeklyBenefit) : `${usd(estimate.weeklyRange[0])}–${usd(estimate.weeklyRange[1])}`} />
            <Tile label="Weeks" value={estimate.minWeeks === estimate.maxWeeks ? `${estimate.maxWeeks}` : `${estimate.minWeeks}–${estimate.maxWeeks}`} />
            <Tile label="If you get the full duration" value={estimate.totalBenefit !== null ? usd(estimate.totalBenefit) : "—"} />
          </div>
        )}
        {estimate && <p className="text-xs text-muted-foreground">{estimate.note}</p>}

        {summary && (
          <ResultBox>
            <p>
              {summary.severanceSentence} {summary.noticeSentence} {summary.maxSentence} {summary.waitingLine} File here:{" "}
              <ExternalTextLink href={summary.filing.url}>{summary.filing.label}</ExternalTextLink>. {summary.closing}
            </p>
            {affected && (
              <p>
                {affected.kind === "florida_weeks"
                  ? `At what you entered, DOL's Florida formula (severance ÷ your average weekly wage, rounded down) gives ${affected.weeks} week${affected.weeks === 1 ? "" : "s"}.`
                  : `At what you entered, DOL's Colorado formula (total additional pay ÷ your usual weekly wage) gives about ${affected.weeks} week${affected.weeks === 1 ? "" : "s"} of postponement.`}{" "}
                The state applies its own figures.
              </p>
            )}
            <p className="text-muted-foreground">{summary.vacationLine}</p>
            <p className="text-xs text-muted-foreground">{summary.flagsAsOf}</p>
          </ResultBox>
        )}

        {estimate && onAddToRunway && estimate.monthlyEquivalent !== null && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={added}
            onClick={() => {
              onAddToRunway(estimate.monthlyEquivalent!, estimate.maxWeeks);
              setAdded(true);
            }}
          >
            {added ? <><Check aria-hidden /> Added to runway</> : <><Plus aria-hidden /> Add to runway calculation</>}
          </Button>
        )}

        {maxSource && <SourceNote source={maxSource} prefix="Maximum weekly benefit" />}
        {severanceSource && <SourceNote source={severanceSource} prefix="Severance and unemployment" />}
        <SourceNote source={UI_BENEFITS_SOURCE} />
        <SourceNote source={UI_FLAGS_SOURCE} prefix={severanceSource ? "Notice-pay, vacation and waiting-week flags" : "Severance, notice-pay, vacation and waiting-week flags"} />
      </CardContent>
    </Card>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-secondary p-3 text-center">
      <p className="text-xs text-primary">{label}</p>
      <p className="mt-0.5 text-base font-semibold text-secondary-foreground tabular-nums">{value}</p>
    </div>
  );
}
