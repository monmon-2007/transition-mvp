"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { computeDeadlines, type DeadlineItem } from "@/lib/deadlines";
import { finalPayInputsFor } from "@/lib/rules/finalPay";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { DateInput, ResultList, useBrowserToday } from "../calculators/client-kit";
import { longDateText } from "../format";

/**
 * "Your dates if you're affected" (report edge 19). Computed only in the browser, after
 * load, from the notice's effective date or the visitor's own last day. Nothing typed here
 * leaves the page.
 */
export function NoticeDates({
  state,
  stateName,
  effectiveDate,
  groupDay,
}: {
  state: string;
  stateName: string;
  effectiveDate: string | null;
  /** A group in this layoff whose last day differs from the notice's date. */
  groupDay?: { name: string; date: string };
}) {
  const today = useBrowserToday();
  const [ownDay, setOwnDay] = useState("");
  const [age40, setAge40] = useState(false);
  const [nextPayday, setNextPayday] = useState("");
  const [payPeriodEnd, setPayPeriodEnd] = useState("");

  const needs = useMemo(() => finalPayInputsFor(state), [state]);
  const lastDay = ownDay || effectiveDate || "";

  const items: DeadlineItem[] = useMemo(() => {
    if (!today || !lastDay) return [];
    return computeDeadlines(
      {
        terminationDate: lastDay,
        groupLayoff: true,
        age40Plus: age40 ? true : null,
        workState: state,
        nextPayday: nextPayday || null,
        payPeriodEnd: payPeriodEnd || null,
      },
      today,
    );
  }, [today, lastDay, age40, state, nextPayday, payPeriodEnd]);

  const visa: DeadlineItem[] = useMemo(() => {
    if (!today || !lastDay) return [];
    return computeDeadlines({ terminationDate: lastDay, visaType: "H-1B", releaseRequired: false }, today).filter((i) => i.id === "immigration-grace-period");
  }, [today, lastDay]);

  return (
    <div className="ph-no-capture space-y-5">
      <p className="text-[15px] text-muted-foreground">
        {ownDay
          ? `Counted from the last day you chose (${longDateText(ownDay)}).`
          : effectiveDate
          ? `Counted from the effective date in the notice (${longDateText(effectiveDate)}), as if it were your last day. If yours is different, use your own.`
          : "This notice doesn't list an effective date. Enter your last day to see your dates."}
      </p>
      {groupDay && (
        <Button type="button" variant="outline" size="sm" onClick={() => setOwnDay(ownDay === groupDay.date ? "" : groupDay.date)}>
          {ownDay === groupDay.date ? "Go back to the notice's date" : `In ${groupDay.name}? Use ${longDateText(groupDay.date)}`}
        </Button>
      )}
      <div className="grid gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-2">
        <DateInput label="Use my own last day" value={ownDay} onChange={setOwnDay} hint="Optional. Stays in this browser." />
        {needs.includes("nextPayday") && (
          <DateInput
            label="Your employer's next regular payday"
            value={nextPayday}
            onChange={setNextPayday}
            hint={`Optional. ${stateName}'s final-pay rule counts from it.`}
          />
        )}
        {needs.includes("payPeriodEnd") && (
          <DateInput
            label="Last day of your final pay period"
            value={payPeriodEnd}
            onChange={setPayPeriodEnd}
            hint={`Optional. ${stateName}'s final-pay rule counts from it.`}
          />
        )}
        <Field label="I'm 40 or older" orientation="horizontal" hint="Shows what a group-layoff packet should include.">
          <Checkbox checked={age40} onCheckedChange={(v) => setAge40(v === true)} />
        </Field>
      </div>

      {!today ? (
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : items.length > 0 ? (
        <div className="space-y-6">
          <ResultList items={items} filePrefix="warn-deadlines" />
          {visa.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-medium text-foreground">If you&apos;re on an H-1B, L-1, O-1, TN or E visa</h3>
              <ResultList items={visa} filePrefix="warn-visa" />
              <p className="text-sm text-muted-foreground">
                The <Link href="/tools/h1b-grace-period-calculator" className="font-medium text-primary underline-offset-2 hover:underline">grace period calculator</Link>{" "}
                adds your I-94 date and the options USCIS has described.
              </p>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter your last day to see your dates.</p>
      )}
    </div>
  );
}
