"use client";

import type { PlanInputs } from "@/lib/planInputs";
import { ChoiceField, DateField, StateField, YesNoField } from "./fields";
import { FieldGrid } from "./RuleCard";

const VISAS = ["H-1B", "H-1B1", "L-1", "O-1", "TN", "E-1", "E-2", "E-3"].map((v) => ({ value: v, label: v }));
const EQUITY = [
  { value: "ISOs", label: "Stock options: ISOs" },
  { value: "NSOs", label: "Stock options: NSOs" },
  { value: "Stock options", label: "Stock options, not sure which type" },
  { value: "RSUs", label: "RSUs" },
  { value: "Stock options and RSUs", label: "Both options and RSUs" },
];

/**
 * The answers that date the plan. "full" also asks the core dates (the no-account plan);
 * "extra" asks only what the intake doesn't (signed-in users).
 */
export function SituationForm({ plan, update, mode }: { plan: PlanInputs; update: (patch: Partial<PlanInputs>) => void; mode: "full" | "extra" }) {
  const hasOptions = /option|iso|nso/i.test(plan.equityType ?? "");
  return (
    <div className="space-y-5">
      {mode === "full" && (
        <FieldGrid>
          <DateField label="Last day of work" value={plan.terminationDate} onChange={(v) => update({ terminationDate: v })} />
          <StateField value={plan.workState} onChange={(v) => update({ workState: v })} hint="Where the work was performed." />
          <YesNoField
            label="Does a severance agreement ask you to sign a release of claims?"
            unsureLabel="Not sure, or no agreement yet"
            value={plan.releaseRequired}
            onChange={(v) => update({ releaseRequired: v })}
          />
          <DateField label="Date you received the agreement" hint="Optional." value={plan.severanceReceivedDate} onChange={(v) => update({ severanceReceivedDate: v })} />
          <DateField label="Signing deadline stated in the agreement" hint="Optional." value={plan.severanceSignDeadline} onChange={(v) => update({ severanceSignDeadline: v })} />
          <DateField label="When your health coverage ends" hint="Optional; we assume the end of the month you leave." value={plan.healthCoverageEnds} onChange={(v) => update({ healthCoverageEnds: v })} />
          <YesNoField label="Do you have a health FSA?" value={plan.hasFsa} onChange={(v) => update({ hasFsa: v })} />
          <ChoiceField label="Stock options or RSUs" placeholder="None" value={plan.equityType} onChange={(v) => update({ equityType: v })} options={EQUITY} />
          {hasOptions && (
            <DateField label="Option exercise deadline in your documents" hint="Optional." value={plan.exerciseDeadline} onChange={(v) => update({ exerciseDeadline: v })} />
          )}
          <ChoiceField label="Work visa" placeholder="None, or another status" value={plan.visaType} onChange={(v) => update({ visaType: v })} options={VISAS} />
          <DateField label="Date to return company equipment" hint="Optional." value={plan.returnEquipmentDeadline} onChange={(v) => update({ returnEquipmentDeadline: v })} />
        </FieldGrid>
      )}
      <FieldGrid>
        <YesNoField label="Are you 40 or older?" unsureLabel="Prefer not to say" value={plan.age40Plus} onChange={(v) => update({ age40Plus: v })} />
        <ChoiceField
          label="Were others laid off at the same time?"
          placeholder="Not sure"
          value={plan.groupLayoff === true ? "yes" : plan.groupLayoff === false ? "no" : null}
          onChange={(v) => update({ groupLayoff: v === "yes" ? true : v === "no" ? false : null })}
          options={[
            { value: "yes", label: "Yes, a group layoff" },
            { value: "no", label: "No, just me" },
          ]}
        />
        <ChoiceField
          label="Does your spouse have health coverage through their job?"
          placeholder="Not sure"
          value={plan.spouseHasPlan === "unsure" ? null : plan.spouseHasPlan}
          onChange={(v) => update({ spouseHasPlan: v ?? "unsure" })}
          options={[
            { value: "yes", label: "Yes" },
            { value: "no", label: "No, or I'm not married" },
          ]}
        />
        {(plan.spouseHasPlan === "yes" || plan.spouseHasPlan === "unsure") && (
          <YesNoField label="Are you losing Medicaid or CHIP coverage?" value={plan.losingMedicaidChip} onChange={(v) => update({ losingMedicaidChip: v })} />
        )}
        {mode === "extra" && <StateField value={plan.workState} onChange={(v) => update({ workState: v })} hint="For your final paycheck and unemployment rules." />}
      </FieldGrid>
    </div>
  );
}
