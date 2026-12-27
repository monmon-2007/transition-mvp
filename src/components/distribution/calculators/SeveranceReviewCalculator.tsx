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

export function SeveranceReviewCalculator({
  embed = false,
  newYorkDefault = null,
  linkPath = toolPath("severance-review-period-calculator"),
}: {
  embed?: boolean;
  /** The New York guide starts with "Yes" chosen. */
  newYorkDefault?: YesNo | null;
  /** The page a copied link opens. */
  linkPath?: string;
}) {
  const [received, setReceived] = useState("");
  const [signed, setSigned] = useState("");
  const [program, setProgram] = useState<Program | null>(null);
  const [age40, setAge40] = useState<YesNo | null>(null);
  const [newYork, setNewYork] = useState<YesNo | null>(newYorkDefault);
  useFragmentDates(KEYS, (v) => {
    if (v.d) setReceived(v.d);
    if (v.s) setSigned(v.s);
  });
  const result = useMemo(() => computeReviewPeriod({ received, program, age40, newYork, signed }), [received, program, age40, newYork, signed]);
  // Under 40, only New York's law can apply, and it's the same for one person or a group.
  const askProgram = age40 !== "no";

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
          <Field label="Did you work in New York State?" group required>
            <RadioGroup value={newYork ?? ""} onValueChange={(v) => setNewYork(v as YesNo)}>
              <RadioGroupOption value="yes" label="Yes, in New York" />
              <RadioGroupOption value="no" label="No, another state" />
            </RadioGroup>
          </Field>
          {askProgram && (
            <Field label="Was the offer part of a group layoff or exit program?" group required className="sm:col-span-2">
              <RadioGroup value={program ?? ""} onValueChange={(v) => setProgram(v as Program)}>
                <RadioGroupOption value="group" label="Yes, a group program" description="Others were let go or offered an exit package at the same time." />
                <RadioGroupOption value="individual" label="No, just me" />
              </RadioGroup>
            </Field>
          )}
        </div>

        {result.errors.map((e) => (
          <Alert key={e} variant="warning">
            <AlertDescription>{e}</AlertDescription>
          </Alert>
        ))}

        {result.applies === false && (
          <Alert>
            <AlertTitle>The federal periods cover workers 40 and older</AlertTitle>
            <AlertDescription>
              The 21- or 45-day review period and the 7-day revocation period come from the Older Workers Benefit Protection Act, which applies to
              releases of age-discrimination claims by workers 40 and older. Under 40, it doesn&apos;t apply, though your agreement, your employer&apos;s
              plan or your state&apos;s law may set other periods. New York is the only state this calculator checks. Look in your
              agreement for a phrase like &ldquo;must be signed and returned by&rdquo;.
            </AlertDescription>
          </Alert>
        )}

        {result.applies === null && result.errors.length === 0 && (
          <p className="text-sm text-muted-foreground">Enter the day you received the agreement and answer each question to see your dates.</p>
        )}

        {result.applies === true && result.items.length > 0 && (
          <div className="space-y-4">
            {result.notice && (
              <Alert variant="warning">
                <AlertDescription>{result.notice}</AlertDescription>
              </Alert>
            )}
            {result.rule === "federal" && newYork === "yes" && (
              <p className="text-sm text-muted-foreground">
                These dates come from the federal rule for workers 40 and older. New York&apos;s law gives at least 21 days and 7 to revoke at any age, so your dates are the same
                or later under the federal rule.
              </p>
            )}
            <ResultList items={result.items} filePrefix="severance-review" />
            {!embed && <CopyDatesLink path={linkPath} values={{ d: received, s: signed }} keys={KEYS} />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
