"use client";

import { parseDate, formatLongDate } from "@/lib/deadlines/dates";
import { SOURCES } from "@/lib/deadlines";
import { loanOffsetDeadline } from "@/lib/rules/loanOffset";
import { usd } from "@/lib/rules/format";
import type { PlanInputs } from "@/lib/planInputs";
import { ChoiceField, DateField, MoneyField, NumberField, YesNoField } from "./fields";
import { ExternalTextLink, FieldGrid, ResultBox, RuleCard, SourceNote } from "./RuleCard";

export type PlanCardProps = {
  plan: PlanInputs;
  update: (patch: Partial<PlanInputs>) => void;
  separation: Date | null;
};

/** Edge 1: a layoff-triggered 401(k) loan offset gets a tax-day deadline, not 60 days. */
export function LoanOffsetCard({ plan, update, separation }: PlanCardProps) {
  const r = plan.has401kLoan
    ? loanOffsetDeadline({
        separation,
        offsetDate: parseDate(plan.loanOffsetDate),
        offsetReason: plan.loanOffsetReason ?? null,
        curePeriodDays: plan.loanCurePeriodDays ?? null,
        cashReceivedDate: parseDate(plan.loanCashReceivedDate),
      })
    : null;
  const balance = plan.loanBalance && plan.loanBalance > 0 ? ` ${usd(plan.loanBalance)}` : "";

  return (
    <RuleCard id="loan-offset" title="401(k) loan after you leave" description="Only matters if you have an outstanding 401(k) or 403(b) loan.">
      <YesNoField label="Do you have an outstanding 401(k) or 403(b) loan?" value={plan.has401kLoan} onChange={(v) => update({ has401kLoan: v })} />
      {plan.has401kLoan && (
        <FieldGrid>
          <MoneyField label="Loan balance" value={plan.loanBalance} onChange={(v) => update({ loanBalance: v })} />
          <DateField
            label="Offset date"
            hint="From your plan's offset notice or Form 1099-R. Leave blank if you don't know yet."
            value={plan.loanOffsetDate}
            onChange={(v) => update({ loanOffsetDate: v })}
          />
          <ChoiceField
            label="Why was the loan offset?"
            value={plan.loanOffsetReason}
            onChange={(v) => update({ loanOffsetReason: v })}
            placeholder="Not sure"
            options={[
              { value: "separation", label: "Because my job ended" },
              { value: "other", label: "For another reason" },
            ]}
          />
          <NumberField
            label="Plan's cure period, in days"
            hint="If your plan says how long you have to repay before the offset. Optional."
            value={plan.loanCurePeriodDays}
            onChange={(v) => update({ loanCurePeriodDays: v })}
          />
          <DateField
            label="Date you received any cash from the plan"
            hint="Optional. Cash has its own 60-day window."
            value={plan.loanCashReceivedDate}
            onChange={(v) => update({ loanCashReceivedDate: v })}
          />
        </FieldGrid>
      )}

      {r && (
        <ResultBox>
          {r.kind === "qplo" ? (
            <>
              <p>
                If your plan reduces (&ldquo;offsets&rdquo;) your account by your unpaid{balance} loan because your job ended, the IRS treats
                that as a distribution. You can generally avoid tax on it by depositing the same amount, from other money, into an IRA or
                eligible plan by {formatLongDate(r.dueDate)}: your federal tax-return due date for {r.offsetYear}, including extensions (
                {formatLongDate(r.extendedDueDate!)} if you get an extension). If you don&apos;t, it&apos;s generally taxable income and may carry
                a 10% additional tax if you&apos;re under 59½. If you left your job in or after the year you turned 55, that exception applies to
                plan distributions, not IRAs. A loan that defaults while you&apos;re still employed (a &ldquo;deemed distribution&rdquo;) generally
                can&apos;t be rolled over. Look for code M on Form 1099-R. Your plan&apos;s rules control; a tax professional can confirm how this
                applies to you.
              </p>
              <p className="font-medium">Estimated rollover deadline: {formatLongDate(r.dueDate)}</p>
            </>
          ) : (
            <p className="font-medium">
              Because this offset isn&apos;t tied to your job ending, or came more than 12 months after it, the usual 60-day rollover window
              applies: by {formatLongDate(r.dueDate)}.
            </p>
          )}
          {r.offsetEstimated && (
            <p className="text-xs text-muted-foreground">
              We estimated the offset date as {formatLongDate(r.offsetDate)}; your plan&apos;s notice gives the actual date.
            </p>
          )}
          {!r.duePublished && r.kind === "qplo" && (
            <p className="text-xs text-muted-foreground">These dates are calendar-computed; the IRS confirms them each January.</p>
          )}
          {r.cashDue && (
            <p>Any cash you received from the plan has its own 60-day rollover window: by {formatLongDate(r.cashDue)}.</p>
          )}
        </ResultBox>
      )}

      <SourceNote source={SOURCES.loanOffset} />
      <p className="text-xs text-muted-foreground">
        More from the IRS:{" "}
        <ExternalTextLink href="https://www.irs.gov/retirement-plans/retirement-plans-faqs-regarding-loans">plan loan FAQs</ExternalTextLink> and{" "}
        <ExternalTextLink href="https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-exceptions-to-tax-on-early-distributions">
          exceptions to the early-distribution tax
        </ExternalTextLink>
        .
      </p>
    </RuleCard>
  );
}
