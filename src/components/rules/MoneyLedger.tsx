"use client";

import Link from "next/link";
import { parseDate } from "@/lib/deadlines/dates";
import { buildLedger, LEDGER_COLUMNS, LEDGER_FOOTER, type LedgerLine } from "@/lib/rules/ledger";
import { loanOffsetDeadline } from "@/lib/rules/loanOffset";
import { computePto, hourlyFromSalary } from "@/lib/rules/pto";
import { usd } from "@/lib/rules/format";
import { uiRow } from "@/lib/rules/unemployment";
import { warnScreen } from "@/lib/rules/warn";
import { estimateWithholding } from "@/lib/rules/withholding";
import { estimateUnemployment } from "@/lib/unemploymentData";
import { RuleCard } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

type Props = Omit<PlanCardProps, "update"> & {
  update?: PlanCardProps["update"];
  /** On the lawyer brief there are no cards above: say where the numbers come from, and don't print an empty section. */
  onBrief?: boolean;
};

/** Edge 27: three labeled columns, never a total. */
export function MoneyLedger({ plan, separation, onBrief = false }: Props) {
  const state = plan.workState ?? null;
  const salary = plan.annualSalary ?? null;
  const paymentYear = parseDate(plan.severanceFirstPaymentDate)?.getUTCFullYear() ?? null;

  const severance =
    plan.severanceGross && plan.severanceGross > 0
      ? (() => {
          const w = estimateWithholding({ amount: plan.severanceGross, ytdWages: plan.ytdWages, ytdSupplemental: plan.ytdSupplemental, paymentYear });
          return { gross: plan.severanceGross, net: w.net, pendingNote: w.pendingNote };
        })()
      : null;

  const pto = state ? computePto(state, { hours: plan.ptoHours ?? null, hourlyRate: salary ? hourlyFromSalary(salary) : null }) : null;
  const ptoLine =
    pto && pto.amount !== null && (pto.status === "mandatory" || plan.ptoPaidOutPerPolicy === true)
      ? { amount: pto.amount, basis: pto.status === "mandatory" ? `${pto.stateName} treats earned vacation as wages paid at separation.` : "You told us your employer's written policy pays it out." }
      : null;

  const ui = state ? estimateUnemployment(state, salary) : null;
  const row = state ? uiRow(state) : null;
  const uiFlag = row
    ? row.severance === "A"
      ? "Severance may delay benefits here (DOL summary)"
      : row.severance === "P"
        ? "Severance may reduce weekly benefits here (DOL summary)"
        : null
    : null;

  const fsaBalance =
    (plan.fsaType === "health" || plan.fsaType === "limited") && plan.fsaElection
      ? Math.max(0, plan.fsaElection - (plan.fsaReimbursed ?? 0))
      : 0;

  const loan = plan.has401kLoan && plan.loanBalance
    ? loanOffsetDeadline({ separation, offsetDate: parseDate(plan.loanOffsetDate), offsetReason: plan.loanOffsetReason ?? null, curePeriodDays: plan.loanCurePeriodDays ?? null })
    : null;

  const coverageMonthly = plan.cobraMonthly && plan.marketplaceMonthly ? plan.cobraMonthly - plan.marketplaceMonthly : 0;

  const warn = state
    ? warnScreen({
        state,
        noticeDate: parseDate(plan.warnNoticeDate),
        separation,
        dailyPay: salary ? salary / 365 : null,
        paidThroughNotice: plan.paidThroughNotice ?? null,
        njFullYears: plan.njFullYears ?? null,
        njWeeklyFinal: plan.njWeeklyFinal ?? null,
        njWeeklyAverage: plan.njWeeklyAverage ?? null,
      })
    : null;
  const warnApplicable = plan.employerHeadcount !== "under50";

  const ledger = buildLedger({
    netSeverance: severance,
    ptoPayout: ptoLine,
    unemployment: ui && ui.weeklyBenefit !== null ? { weekly: ui.weeklyBenefit, weeks: ui.maxWeeks, stateName: ui.stateName, flag: uiFlag } : null,
    healthFsa: fsaBalance > 0 ? { balance: fsaBalance, coverageEnd: parseDate(plan.fsaCoverageEnd) ?? separation } : null,
    loanOffset: loan && plan.loanBalance ? { amount: plan.loanBalance, dueDate: loan.dueDate } : null,
    coverageDifference: coverageMonthly > 0 ? { monthly: coverageMonthly, months: plan.coverageMonths ?? 6 } : null,
    njSeverance: warnApplicable && warn?.nj?.amount ? { amount: warn.nj.amount } : null,
    warnUpperBound: warnApplicable && warn?.backPayUpperBound ? { amount: warn.backPayUpperBound, lawName: warn.lawName } : null,
  });

  const empty = !ledger.comingToYou.length && !ledger.benefitsToClaim.length && !ledger.atRisk.length;

  return (
    <RuleCard
      id="ledger"
      title="Your money, item by item"
      description={`Every dollar item from ${onBrief ? "your plan" : "the cards above"}, in three columns. We never add them up, because they aren't the same kind of money.`}
      className={onBrief && empty ? "print:hidden" : undefined}
    >
      {empty && onBrief ? (
        <p className="text-muted-foreground">
          Nothing entered yet. Add your numbers on your <Link href="/app/money" className="underline">Money</Link> and{" "}
          <Link href="/app/deadlines" className="underline">Deadlines</Link> pages and they appear here. This section won&apos;t print while it&apos;s empty.
        </p>
      ) : empty ? (
        <p className="text-muted-foreground">Fill in the cards above (severance, final pay, unemployment, health, 401(k) loan) and your items appear here.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <Column title={LEDGER_COLUMNS.comingToYou} lines={ledger.comingToYou} />
          <Column title={LEDGER_COLUMNS.benefitsToClaim} lines={ledger.benefitsToClaim} />
          <Column title={LEDGER_COLUMNS.atRisk} lines={ledger.atRisk} />
        </div>
      )}
      <p className="text-xs text-muted-foreground">{LEDGER_FOOTER}</p>
    </RuleCard>
  );
}

function Column({ title, lines }: { title: string; lines: LedgerLine[] }) {
  return (
    <section className="space-y-2 rounded-md border border-border p-3">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {lines.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nothing here yet.</p>
      ) : (
        <ul className="space-y-3">
          {lines.map((l) => (
            <li key={l.id} className="space-y-0.5">
              <p className="flex items-baseline justify-between gap-2">
                <span className="text-foreground">{l.label}</span>
                <span className="font-mono tabular-nums text-foreground">{usd(l.amount)}</span>
              </p>
              {l.flag && <p className="text-xs font-medium text-warning">{l.flag}</p>}
              <p className="text-xs text-muted-foreground">{l.detail}</p>
              <p className="text-xs text-muted-foreground">Source: {l.source}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
