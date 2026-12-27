"use client";

import { useMemo, useState } from "react";
import { longDate } from "@/lib/rules/format";
import { H1B_PAYMENT_STATUS_CHECKED, USCIS_OPTIONS_NOTE, USCIS_OPTIONS_PAGE, VISA_RULES_CHECKED } from "@/lib/rules/visaStatus";
import { VISA_RULE_MONITOR_ACTIVE } from "@/components/rules/VisaGraceCard";
import { ExternalTextLink } from "@/components/rules/RuleCard";
import { NativeSelect } from "@/components/rules/fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { computeGracePeriod, GRACE_CLASSIFICATIONS, type GraceClassification } from "./gracePeriod";
import { CopyDatesLink, DateInput, ResultList, useFragmentDates } from "./client-kit";
import { toolPath } from "./registry";

/** Fragment keys (dates only; never the visa type): d = last day of employment, i = end of authorized stay. */
const KEYS = ["d", "i"] as const;

export function GracePeriodCalculator({ embed = false }: { embed?: boolean }) {
  const [classification, setClassification] = useState<GraceClassification>("H-1B");
  const [lastDay, setLastDay] = useState("");
  const [stayEnd, setStayEnd] = useState("");
  useFragmentDates(KEYS, (v) => {
    if (v.d) setLastDay(v.d);
    if (v.i) setStayEnd(v.i);
  });
  const result = useMemo(() => computeGracePeriod({ classification, lastDay, stayEnd }), [classification, lastDay, stayEnd]);

  return (
    <Card className="ph-no-capture">
      <CardHeader>
        <CardTitle className="text-base">H-1B / L-1 / O-1 / TN / E-3 / H-1B1 / E-1 / E-2 grace period: estimate under the current rule</CardTitle>
        <CardDescription>Your answers stay in this browser.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 text-sm">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Classification">
            <NativeSelect value={classification} onChange={(e) => setClassification(e.target.value as GraceClassification)}>
              {GRACE_CLASSIFICATIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <DateInput label="Last day of employment" value={lastDay} onChange={setLastDay} required />
          <DateInput label="End of your authorized stay" value={stayEnd} onChange={setStayEnd} hint="Optional. From your I-94 or approval notice." />
        </div>

        {result.errors.map((e) => (
          <Alert key={e} variant="warning">
            <AlertDescription>{e}</AlertDescription>
          </Alert>
        ))}

        {result.item ? (
          <div className="space-y-4">
            <ResultList items={[result.item]} filePrefix="grace-period" />
            <p className="text-xs text-muted-foreground">Rule last verified: {longDate(VISA_RULES_CHECKED)}.</p>
            {!embed && <CopyDatesLink path={toolPath("h1b-grace-period-calculator")} values={{ d: lastDay, i: stayEnd }} keys={KEYS} />}
          </div>
        ) : (
          <p className="text-muted-foreground">Enter your last day of employment to see the estimate.</p>
        )}

        <div className="space-y-4 border-t border-border pt-4">
          <p>
            Proposed change: On Sept 11, 2026, DHS proposed eliminating this grace period (Federal Register document 2026-18631; docket
            USCIS-2026-0364). Public comments closed Nov 10, 2026. As of {longDate(VISA_RULES_CHECKED)}, it is a proposal, not a final rule. If it
            becomes final, it would apply as stated in the final rule.{VISA_RULE_MONITOR_ACTIVE ? " We check for updates every week." : ""}
          </p>

          <div className="space-y-1">
            <p className="font-medium">Options USCIS has described for workers whose employment ends</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>A new employer files a petition for you. For H-1B, work for the new employer can generally begin once a non-frivolous petition is filed.</li>
              <li>A change of status, for example to B-2 visitor, H-4 dependent or F-1 student. B-1/B-2 visitors may not work.</li>
              <li>Adjustment of status, if eligible.</li>
              <li>A &ldquo;compelling circumstances&rdquo; work permit, for some people with an approved I-140, for up to one year.</li>
              <li>Leaving the United States.</li>
            </ul>
            <p className="text-muted-foreground">
              Which, if any, fits your situation is a legal question. An immigration attorney or a DOJ-accredited representative can advise you.
            </p>
            <p className="text-muted-foreground">
              {USCIS_OPTIONS_NOTE} <ExternalTextLink href={USCIS_OPTIONS_PAGE.url}>{USCIS_OPTIONS_PAGE.label}</ExternalTextLink>
            </p>
          </div>

          <p className="text-muted-foreground">
            If you were in H-1B status and your employer ended your job before your authorized period ended, federal rules generally require the
            employer to pay the reasonable cost of return transportation. Ask your employer or attorney.
          </p>
          <p className="text-muted-foreground">
            $100,000 H-1B payment: As of {longDate(H1B_PAYMENT_STATUS_CHECKED)}, federal courts have blocked collection of this payment, and appeals
            continue. It applied to certain new petitions for people outside the United States. If you are thinking about leaving the U.S., ask an
            immigration attorney how current fee rules could affect a future petition.
          </p>

          <div className="space-y-1">
            <p className="font-medium">Find help</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>
                AILA &ldquo;Find an Immigration Lawyer&rdquo; (free; AILA says it is not a lawyer referral service):{" "}
                <ExternalTextLink href="https://ailalawyer.com/">ailalawyer.com</ExternalTextLink>
              </li>
              <li>
                Free or low-cost help: the U.S. Department of Justice&apos;s list of recognized organizations and accredited representatives:{" "}
                <ExternalTextLink href="https://www.justice.gov/eoir/recognition-accreditation-roster-reports">
                  justice.gov/eoir/recognition-accreditation-roster-reports
                </ExternalTextLink>
              </li>
            </ul>
          </div>
          <p className="text-xs text-muted-foreground">NovaPivots is not a law firm and does not give immigration advice.</p>
        </div>
      </CardContent>
    </Card>
  );
}
