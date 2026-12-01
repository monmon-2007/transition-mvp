"use client";

import { addDays, formatLongDate, parseDate } from "@/lib/deadlines/dates";
import { SOURCES } from "@/lib/deadlines";
import { longDate, usd } from "@/lib/rules/format";
import { ChoiceField, DateField, MoneyField, NumberField, YesNoField } from "./fields";
import { ExternalTextLink, FieldGrid, ResultBox, RuleCard, SourceNote } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

/**
 * The date the 2027 ACA subsidy status was confirmed on HealthCare.gov and Congress.gov.
 * The subsidy line stays hidden until someone sets it (report edge 6: primary check first).
 */
export const SUBSIDY_STATUS_VERIFIED_ON: string | null = null;

/** Edge 6: HSA, deductible, FSA and subsidy facts beside the COBRA-vs-Marketplace comparison. */
export function HealthMoneyFacts({ plan, update, separation }: PlanCardProps) {
  const fsaEnd = parseDate(plan.fsaCoverageEnd) ?? separation;
  const claimsBy = fsaEnd && plan.fsaRunOutDays ? addDays(fsaEnd, Math.round(plan.fsaRunOutDays)) : null;
  const showBronze = plan.hasHsa === true || plan.plannedMetal === "bronze" || plan.plannedMetal === "catastrophic";

  return (
    <RuleCard id="health-money" title="Health money: HSA, deductible and FSA" description="Facts that change the COBRA-versus-Marketplace math. Stays in this browser.">
      <FieldGrid>
        <YesNoField label="Do you have an HSA?" value={plan.hasHsa} onChange={(v) => update({ hasHsa: v })} />
        <ChoiceField
          label="Marketplace plan level you're looking at"
          value={plan.plannedMetal as "bronze" | "catastrophic" | "silver" | "gold" | "platinum" | null | undefined}
          onChange={(v) => update({ plannedMetal: v })}
          placeholder="Not sure yet"
          options={[
            { value: "bronze", label: "Bronze" },
            { value: "catastrophic", label: "Catastrophic" },
            { value: "silver", label: "Silver" },
            { value: "gold", label: "Gold" },
            { value: "platinum", label: "Platinum" },
          ]}
        />
        <MoneyField label="Paid toward this year's deductible so far" hint="Optional." value={plan.deductiblePaid} onChange={(v) => update({ deductiblePaid: v })} />
        <ChoiceField
          label="Flexible spending account (FSA)"
          value={plan.fsaType}
          onChange={(v) => update({ fsaType: v, hasFsa: v === "health" || v === "limited" ? true : plan.hasFsa })}
          placeholder="None or not sure"
          options={[
            { value: "health", label: "Health FSA" },
            { value: "limited", label: "Limited-purpose FSA" },
            { value: "dependent", label: "Dependent care FSA" },
          ]}
        />
        {plan.fsaType && (
          <>
            <MoneyField label="Annual FSA election" value={plan.fsaElection} onChange={(v) => update({ fsaElection: v })} />
            {plan.fsaType === "dependent" ? (
              <MoneyField label="Contributed so far" value={plan.fsaContributed} onChange={(v) => update({ fsaContributed: v })} />
            ) : (
              <MoneyField label="Reimbursed so far" value={plan.fsaReimbursed} onChange={(v) => update({ fsaReimbursed: v })} />
            )}
            <DateField label="FSA coverage end date" hint="Often your last day." value={plan.fsaCoverageEnd} onChange={(v) => update({ fsaCoverageEnd: v })} />
            <NumberField label="Plan's claim run-out period, in days" hint="From your FSA administrator." value={plan.fsaRunOutDays} onChange={(v) => update({ fsaRunOutDays: v })} />
          </>
        )}
      </FieldGrid>

      <ResultBox>
        {plan.hasHsa !== false && (
          <p>
            HSA money generally can&apos;t pay insurance premiums, but IRS rules make exceptions for COBRA premiums and for health coverage premiums
            while you&apos;re receiving unemployment compensation, including for a spouse or dependent. Your HSA stays yours after you leave. (IRS
            Publication 969.)
          </p>
        )}
        {showBronze && (
          <p>
            From 2026, bronze and catastrophic plans bought through the Marketplace count as HSA-eligible plans. (IRS{" "}
            <ExternalTextLink href="https://www.irs.gov/pub/irs-drop/n-26-05.pdf">Notice 2026-5</ExternalTextLink>.)
          </p>
        )}
        {typeof plan.deductiblePaid === "number" && (
          <p>
            You&apos;ve paid {usd(plan.deductiblePaid)} toward this year&apos;s deductible. COBRA continues the same plan, so that progress generally
            carries over for the rest of the plan year. A new Marketplace plan generally starts your deductible and out-of-pocket totals over. While
            you&apos;re enrolled in COBRA, you can&apos;t get Marketplace premium savings.
          </p>
        )}
        {SUBSIDY_STATUS_VERIFIED_ON && (
          <p>
            Marketplace estimates use 2027 rules as of {longDate(SUBSIDY_STATUS_VERIFIED_ON)}. The expanded premium tax credits ended after 2025
            unless Congress changes that.
          </p>
        )}
        {(plan.fsaType === "health" || plan.fsaType === "limited") && (
          <p>
            The full amount you elected for the year is generally available for eligible expenses before {fsaEnd ? formatLongDate(fsaEnd) : "your coverage ends"},
            even if you haven&apos;t contributed it all yet. Expenses after {fsaEnd ? formatLongDate(fsaEnd) : "that date"} generally aren&apos;t reimbursable
            unless you elect COBRA for the FSA, if your plan offers it.{" "}
            {claimsBy
              ? `Submit claims for earlier expenses by ${formatLongDate(claimsBy)}; your plan sets this window.`
              : "Your plan sets the window for submitting claims for earlier expenses; add its run-out period above to see the date."}
          </p>
        )}
        {plan.fsaType === "dependent" && <p>Only what you&apos;ve contributed is available. Check your plan&apos;s rules for expenses after you leave.</p>}
      </ResultBox>

      <FieldGrid>
        <MoneyField label="COBRA monthly premium" hint="From your COBRA notice. For your money ledger." value={plan.cobraMonthly} onChange={(v) => update({ cobraMonthly: v })} />
        <MoneyField label="Marketplace monthly premium you're considering" hint="After any tax credit." value={plan.marketplaceMonthly} onChange={(v) => update({ marketplaceMonthly: v })} />
        <NumberField label="Months you expect to need coverage" value={plan.coverageMonths} onChange={(v) => update({ coverageMonths: v })} />
      </FieldGrid>
      <SourceNote source={SOURCES.fsa} />
    </RuleCard>
  );
}
