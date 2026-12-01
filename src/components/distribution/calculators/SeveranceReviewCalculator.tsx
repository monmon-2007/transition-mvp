"use client";

import { useMemo, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { RadioGroup, RadioGroupOption } from "@/components/ui/radio-group";
import { computeReviewPeriod, type Program, type YesNo } from "./reviewPeriod";
import { CopyDatesLink, DateInput, ResultList, useFragmentDates } from "./client-kit";
import { toolPath } from "./registry";

/** Fragment keys (dates only): d = agreement received, s = signed. */
const KEYS = ["d", "s"] as const;

export function SeveranceReviewCalculator({ embed = false }: { embed?: boolean }) {
  const [received, setReceived] = useState("");
  const [signed, setSigned] = useState("");
  const [program, setProgram] = useState<Program | null>(null);
  const [age40, setAge40] = useState<YesNo | null>(null);
  useFragmentDates(KEYS, (v) => {
    if (v.d) setReceived(v.d);
    if (v.s) setSigned(v.s);
  });
  const result = useMemo(() => computeReviewPeriod({ received, program, age40, signed }), [received, program, age40, signed]);

  return (
    <Card className="ph-no-capture">
      <CardHeader>
        <CardTitle className="text-base">Your review period</CardTitle>
        <CardDescription>Use the date you received the final version of the agreement.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <DateInput label="Day you received the agreement" value={received} onChange={setReceived} required />
          <DateInput label="Day you signed it" value={signed} onChange={setSigned} hint="Optional. Dates your 7-day revocation window." />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Were you 40 or older when you got the offer?" group required>
            <RadioGroup value={age40 ?? ""} onValueChange={(v) => setAge40(v as YesNo)}>
              <RadioGroupOption value="yes" label="Yes, 40 or older" />
              <RadioGroupOption value="no" label="No, under 40" />
            </RadioGroup>
          </Field>
          <Field label="Was the offer part of a group layoff or exit program?" group required>
            <RadioGroup value={program ?? ""} onValueChange={(v) => setProgram(v as Program)}>
              <RadioGroupOption value="group" label="Yes, a group program" description="Others were let go or offered an exit package at the same time." />
              <RadioGroupOption value="individual" label="No, just me" />
            </RadioGroup>
          </Field>
        </div>

        {result.errors.map((e) => (
          <Alert key={e} variant="warning">
            <AlertDescription>{e}</AlertDescription>
          </Alert>
        ))}

        {result.applies === false && (
          <Alert>
            <AlertTitle>These federal periods cover workers 40 and older</AlertTitle>
            <AlertDescription>
              The 21- or 45-day review period and the 7-day revocation period come from the Older Workers Benefit Protection Act, which applies to
              releases of age-discrimination claims by workers 40 and older. Under 40, it doesn&apos;t apply, though your agreement, your employer&apos;s
              plan or state law may set other periods. Look in your agreement for a phrase like &ldquo;must be signed and returned by&rdquo;.
            </AlertDescription>
          </Alert>
        )}

        {result.applies === null && result.errors.length === 0 && (
          <p className="text-sm text-muted-foreground">Enter the day you received the agreement and answer both questions to see your dates.</p>
        )}

        {result.applies === true && result.items.length > 0 && (
          <div className="space-y-4">
            <ResultList items={result.items} filePrefix="severance-review" />
            {!embed && <CopyDatesLink path={toolPath("severance-review-period-calculator")} values={{ d: received, s: signed }} keys={KEYS} />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
