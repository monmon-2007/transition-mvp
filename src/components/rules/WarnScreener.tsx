"use client";

import { parseDate } from "@/lib/deadlines/dates";
import { usd } from "@/lib/rules/format";
import { WARN_FALLBACK_LINK, warnScreen } from "@/lib/rules/warn";
import { ChoiceField, DateField, MoneyField, NumberField, StateField, YesNoField } from "./fields";
import { ExternalTextLink, FieldGrid, ResultBox, RuleCard, SourceNote } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

/**
 * Edge 22. Coverage depends on facts users often can't see (headcount, how sites are
 * counted, exceptions), so this never says the law applies: it shows the rule, an
 * "if covered" upper bound, and where to check.
 */
export function WarnScreener({ plan, update, separation }: PlanCardProps) {
  const r = warnScreen({
    state: plan.workState,
    noticeDate: parseDate(plan.warnNoticeDate),
    separation,
    dailyPay: plan.annualSalary ? plan.annualSalary / 365 : null,
    paidThroughNotice: plan.paidThroughNotice ?? null,
    njFullYears: plan.njFullYears ?? null,
    njWeeklyFinal: plan.njWeeklyFinal ?? null,
    njWeeklyAverage: plan.njWeeklyAverage ?? null,
  });
  const small = plan.employerHeadcount === "under50";
  const list = r.list ?? WARN_FALLBACK_LINK;

  return (
    <RuleCard id="warn" title="Advance notice of a layoff (WARN)" description="Some layoffs require written notice weeks in advance. Whether a law covers yours depends on facts like headcount.">
      <FieldGrid>
        <StateField value={plan.workState} onChange={(v) => update({ workState: v })} />
        <ChoiceField
          label="About how many people did your employer have?"
          value={plan.employerHeadcount}
          onChange={(v) => update({ employerHeadcount: v })}
          placeholder="Not sure"
          options={[
            { value: "under50", label: "Fewer than 50" },
            { value: "50to99", label: "50 to 99" },
            { value: "100plus", label: "100 or more" },
          ]}
        />
        <ChoiceField
          label={r.lawKey === "NY" ? "Were 25 or more laid off at your site?" : "Were 50 or more laid off at your site?"}
          value={plan.siteLayoff}
          onChange={(v) => update({ siteLayoff: v })}
          placeholder="Not sure"
          options={[
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
          ]}
        />
        <DateField label="Date you received written notice" value={plan.warnNoticeDate} onChange={(v) => update({ warnNoticeDate: v })} />
        <YesNoField label="Were you paid through the notice period?" value={plan.paidThroughNotice} onChange={(v) => update({ paidThroughNotice: v })} />
        <MoneyField label="Annual salary" hint="Optional; used for daily pay (salary ÷ 365)." value={plan.annualSalary} onChange={(v) => update({ annualSalary: v })} />
        {r.lawKey === "NJ" && (
          <>
            <NumberField label="Full years you worked there" value={plan.njFullYears} onChange={(v) => update({ njFullYears: v })} />
            <MoneyField label="Final weekly pay" value={plan.njWeeklyFinal} onChange={(v) => update({ njWeeklyFinal: v })} />
            <MoneyField label="Average weekly pay over the last 3 years" value={plan.njWeeklyAverage} onChange={(v) => update({ njWeeklyAverage: v })} />
          </>
        )}
      </FieldGrid>

      <ResultBox>
        {small ? (
          <p>
            Based on what you entered, your employer may be smaller than WARN laws cover ({r.law.employerThreshold} under the {r.lawName === "federal" ? "federal law" : `${r.lawName} law`}). How
            employees are counted can change that; an employment lawyer can tell you if a notice law applies.
          </p>
        ) : (
          <>
            <p>
              Based on what you entered, your layoff may be the kind where {r.lawName} law requires advance written notice.{" "}
              {r.noticeDays !== null ? `You told us you received ${r.noticeDays} days' notice; the law's period is ${r.requiredDays} days.` : `The law's period is ${r.requiredDays} days.`}{" "}
              If the law applies and no exception does, workers can seek back pay and benefits for the shortfall (up to 60 days). Only a court or
              agency can decide this; an employment lawyer can tell you if it applies. You can check whether your employer filed a notice here:{" "}
              <ExternalTextLink href={list.url}>{list.label}</ExternalTextLink>.
            </p>
            {r.backPayUpperBound !== null && r.shortfall !== null && r.shortfall > 0 && (
              <p>
                Upper bound if covered: {usd(r.backPayUpperBound)} ({Math.min(r.shortfall, 60)} days × your daily pay). This assumes the law applies
                and you weren&apos;t paid through the notice period. Under the federal law, the amount is reduced by wages and certain other
                payments the employer made for that period (29 U.S.C. 2104(a)(2)).
              </p>
            )}
            {r.nj && (
              <p>
                New Jersey&apos;s WARN law requires covered employers to pay severance of one week of pay for each full year of employment, plus four
                more weeks if notice was short.
                {r.nj.amount !== null && r.nj.baseWeeks > 0
                  ? ` At what you entered, that would be ${r.nj.weeks} weeks, about ${usd(r.nj.amount)}.`
                  : " Enter your years and weekly pay to see the figure."}{" "}
                This severance can&apos;t be waived without approval of the NJ Labor Commissioner or a court (N.J.S.A. 34:21-2).
              </p>
            )}
            {r.nj && r.law.unresolved && <p className="text-xs text-muted-foreground">{r.law.unresolved}</p>}
          </>
        )}
        <p className="text-xs text-muted-foreground">
          Covered here: the federal law and California, New Jersey, New York and Washington. {r.law.layoffThreshold && `Typical trigger: ${r.law.layoffThreshold}.`}
        </p>
      </ResultBox>
      <SourceNote source={r.provenance} />
    </RuleCard>
  );
}
