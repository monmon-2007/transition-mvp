"use client";

import { useState } from "react";
import { formatLongDate } from "@/lib/deadlines/dates";
import { mapVests, parseVestSchedule } from "@/lib/rules/rsu";
import { usd } from "@/lib/rules/format";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MoneyField } from "./fields";
import { FieldGrid, ResultBox, RuleCard } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

/** Edge 25: vests mapped around the separation date. States no entitlement either way. */
export function RsuCard({ plan, update, separation }: PlanCardProps) {
  const vests = plan.rsuVests ?? [];
  const [text, setText] = useState(() => vests.map((v) => `${v.date}, ${v.shares}`).join("\n"));
  const map = separation && vests.length ? mapVests(vests, separation, plan.rsuPrice ?? null) : null;

  return (
    <RuleCard id="rsus" title="Your RSU vest dates around your separation date" description="Paste your vest schedule from your equity portal: one vest per line, a date and a number of shares.">
      <Field label="Vest schedule" hint={`For example "2027-03-15, 250". We read ${vests.length} vest${vests.length === 1 ? "" : "s"}.`}>
        <Textarea
          rows={4}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            update({ rsuVests: parseVestSchedule(e.target.value) });
          }}
          placeholder={"2026-11-15, 120\n2027-02-15, 120"}
        />
      </Field>
      <FieldGrid>
        <Field label="Where your separation date comes from" hint='For example "your severance agreement, Section 2".'>
          <Input value={plan.separationSource ?? ""} onChange={(e) => update({ separationSource: e.target.value || null })} />
        </Field>
        <MoneyField label="Price per share (optional)" hint="Only to see share counts in dollars." value={plan.rsuPrice} onChange={(v) => update({ rsuPrice: v })} />
      </FieldGrid>

      {!separation && vests.length > 0 && <p className="text-muted-foreground">Add your last day of work to map your vests.</p>}

      {map && separation && (
        <ResultBox>
          <p>
            Separation date used: {formatLongDate(separation)} (from {plan.separationSource || "the last day you entered"})
          </p>
          <p>
            Last scheduled vest on or before that date:{" "}
            {map.last ? `${formatLongDate(map.last.date)}, ${map.last.shares.toLocaleString("en-US")} shares` : "none in the schedule you entered"}
          </p>
          <p>
            Next scheduled vest after that date:{" "}
            {map.next
              ? `${formatLongDate(map.next.date)}, ${map.next.shares.toLocaleString("en-US")} shares (${map.next.daysAfter} days after your separation date)`
              : "none in the schedule you entered"}
          </p>
          <p>
            Shares scheduled to vest after your separation date: {map.totalAfter.toLocaleString("en-US")} (from the schedule you entered)
            {map.valueAfter !== null ? `; ${usd(map.valueAfter)} at the price you entered` : ""}
          </p>
        </ResultBox>
      )}

      <p>
        Under many RSU plans, shares scheduled to vest after employment ends are forfeited unless the plan, the award agreement or a severance
        agreement says otherwise.
      </p>
      <div className="space-y-1">
        <p className="font-medium">Things people often check:</p>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Which date counts as your separation date (for example, the day you were told vs. the last day of a paid notice period)</li>
          <li>Whether your plan has a layoff or involuntary-termination provision</li>
          <li>Whether any vesting is offered in exchange for signing a release</li>
        </ul>
      </div>
      <p className="text-muted-foreground">
        Items sometimes discussed in layoff negotiations include accelerated vesting, a later separation date, or a longer option exercise window.
        Whether any is available depends on your employer and your documents. An employment lawyer can advise on your situation.
      </p>
      <p className="text-xs text-muted-foreground">
        Tax note: Employers often withhold federal income tax on supplemental wages at a flat 22% (37% above $1 million in a year), which may be
        less than your actual tax rate. (IRS Publication 15, 2026.)
      </p>
    </RuleCard>
  );
}
