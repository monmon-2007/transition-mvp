"use client";

import { useState } from "react";
import { computeDeadlines } from "@/lib/deadlines";
import { finalPayInputsFor, finalPayReasonMatters, type SeparationReason } from "@/lib/rules/finalPay";
import { Field } from "@/components/ui/field";
import { RadioGroup, RadioGroupOption } from "@/components/ui/radio-group";
import { DateInput, ResultList } from "./client-kit";

/**
 * Final-paycheck deadline for one state (edges 18 and 21). Runs in the browser on the same
 * engine as the deadline plan; nothing is sent anywhere.
 */
export function FinalPayCalculator({ state, stateName }: { state: string; stateName: string }) {
  const [lastDay, setLastDay] = useState("");
  const [nextPayday, setNextPayday] = useState("");
  const [payPeriodEnd, setPayPeriodEnd] = useState("");
  const [demandDate, setDemandDate] = useState("");
  const [reason, setReason] = useState<SeparationReason | null>(null);
  const askReason = finalPayReasonMatters(state);
  const needs = finalPayInputsFor(state, reason);

  const items = lastDay
    ? computeDeadlines({
        terminationDate: lastDay,
        workState: state,
        nextPayday: nextPayday || null,
        payPeriodEnd: payPeriodEnd || null,
        wageDemandDate: demandDate || null,
        separationReason: reason,
        releaseRequired: false,
        age40Plus: false,
      }).filter((i) => i.id === "pay.final-paycheck")
    : [];

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      {askReason && (
        <Field label="How did your job end?" hint={`${stateName} sets different deadlines. Leave it blank to see the earlier date.`} group>
          <RadioGroup value={reason ?? ""} onValueChange={(v) => setReason(v as SeparationReason)}>
            <RadioGroupOption value="layoff" label="I was laid off" />
            <RadioGroupOption value="discharge" label="I was fired" />
          </RadioGroup>
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <DateInput label="Your last day of work" value={lastDay} onChange={setLastDay} required />
        {needs.includes("nextPayday") && (
          <DateInput label="Your employer's next regular payday" value={nextPayday} onChange={setNextPayday} />
        )}
        {needs.includes("payPeriodEnd") && (
          <DateInput label="Last day of the pay period you were in" value={payPeriodEnd} onChange={setPayPeriodEnd} />
        )}
        {needs.includes("demandDate") && (
          <DateInput label="Date you asked in writing for your final pay" value={demandDate} onChange={setDemandDate} />
        )}
      </div>
      {items.length > 0 ? (
        <ResultList items={items} filePrefix={`final-paycheck-${stateName.toLowerCase().replace(/\s+/g, "-")}`} />
      ) : (
        <p className="text-sm text-muted-foreground">Enter your last day of work to see your date.</p>
      )}
    </div>
  );
}
