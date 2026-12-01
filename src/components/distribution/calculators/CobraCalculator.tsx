"use client";

import { useMemo, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { computeCobra } from "./cobra";
import { CopyDatesLink, DateInput, ResultList, useFragmentDates } from "./client-kit";
import { toolPath } from "./registry";

/** Fragment keys: d = last day of coverage, n = election notice, e = election day. */
const KEYS = ["d", "n", "e"] as const;

export function CobraCalculator({ embed = false }: { embed?: boolean }) {
  const [coverageEnd, setCoverageEnd] = useState("");
  const [noticeDate, setNoticeDate] = useState("");
  const [electionDate, setElectionDate] = useState("");
  useFragmentDates(KEYS, (v) => {
    if (v.d) setCoverageEnd(v.d);
    if (v.n) setNoticeDate(v.n);
    if (v.e) setElectionDate(v.e);
  });
  const result = useMemo(() => computeCobra({ coverageEnd, noticeDate, electionDate }), [coverageEnd, noticeDate, electionDate]);

  return (
    // ph-no-capture: analytics never records these inputs or results.
    <Card className="ph-no-capture">
      <CardHeader>
        <CardTitle className="text-base">Your COBRA dates</CardTitle>
        <CardDescription>Only the first date is needed. Leave the others blank if you don&apos;t know them yet.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <DateInput label="Last day of your job-based coverage" value={coverageEnd} onChange={setCoverageEnd} required hint="Often the last day of the month you leave. HR or your benefits portal has it." />
          <DateInput label="Day you got the COBRA election notice" value={noticeDate} onChange={setNoticeDate} hint="Optional. It can arrive weeks after coverage ends." />
          <DateInput label="Day you elect (or plan to)" value={electionDate} onChange={setElectionDate} hint="Optional. Dates your first payment." />
        </div>

        {result.errors.map((e) => (
          <Alert key={e} variant="warning">
            <AlertDescription>{e}</AlertDescription>
          </Alert>
        ))}

        {result.items.length > 0 ? (
          <div className="space-y-4">
            <ResultList items={result.items} filePrefix="cobra" />
            {!embed && <CopyDatesLink path={toolPath("cobra-deadline-calculator")} values={{ d: coverageEnd, n: noticeDate, e: electionDate }} keys={KEYS} />}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Enter the last day of your coverage to see your dates.</p>
        )}
      </CardContent>
    </Card>
  );
}
