"use client";

import { addDays, earlier, formatLongDate, parseDate } from "@/lib/deadlines/dates";
import { SOURCES } from "@/lib/deadlines";
import { longDate } from "@/lib/rules/format";
import { H1B_PAYMENT_STATUS_CHECKED, USCIS_OPTIONS_NOTE, USCIS_OPTIONS_PAGE, VISA_RULES_CHECKED } from "@/lib/rules/visaStatus";
import { DateField } from "./fields";
import { ExternalTextLink, ResultBox, RuleCard, SourceNote } from "./RuleCard";
import type { PlanCardProps } from "./LoanOffsetCard";

/**
 * Set to true once the weekly check of RIN 1615-AD22 (federal rule monitor) is running.
 * Until then the card doesn't promise weekly checks.
 */
export const VISA_RULE_MONITOR_ACTIVE = false;

/** Edge 9 (card): the grace-period estimate under the current rule, with the proposed change beside it. Free, never advice. */
export function VisaGraceCard({ plan, update, separation }: PlanCardProps) {
  const stayEnd = parseDate(plan.authorizedStayEnd);
  const end = separation ? earlier(addDays(separation, 60), stayEnd) : null;
  const asOf = longDate(VISA_RULES_CHECKED);

  return (
    <RuleCard id="visa" title="H-1B / L-1 / O-1 / TN / E-3 / H-1B1 / E-1 / E-2 grace period: estimate under the current rule">
      <DateField
        label="End of your authorized stay (optional)"
        hint="From your I-94 or approval notice. Stays in this browser."
        value={plan.authorizedStayEnd}
        onChange={(v) => update({ authorizedStayEnd: v })}
      />
      {end && separation ? (
        <ResultBox>
          <p className="font-medium">
            Estimated end date: {formatLongDate(end)}, the earlier of 60 days after your last day of employment ({formatLongDate(separation)}) or
            the end of your authorized stay ({stayEnd ? `${formatLongDate(stayEnd)}, which you entered` : "not entered"}).
          </p>
          <p>
            Under the current rule (8 CFR 214.1(l)(2)), DHS may allow up to 60 consecutive days, once per authorization period. It does not allow
            you to work, and DHS may shorten or deny it. Some attorneys have reported enforcement notices issued during this period.
          </p>
          <p className="text-xs text-muted-foreground">Rule last verified: {asOf}.</p>
        </ResultBox>
      ) : (
        <p className="text-muted-foreground">Add your last day of work to see the estimate.</p>
      )}

      <p>
        Proposed change: On Sept 11, 2026, DHS proposed eliminating this grace period (Federal Register document 2026-18631; docket
        USCIS-2026-0364). Public comments closed Nov 10, 2026. As of {asOf}, it is a proposal, not a final rule. If it becomes final, it would
        apply as stated in the final rule.{VISA_RULE_MONITOR_ACTIVE ? " We check for updates every week." : ""}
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
            <ExternalTextLink href="https://www.justice.gov/eoir/recognition-accreditation-roster-reports">justice.gov/eoir/recognition-accreditation-roster-reports</ExternalTextLink>
          </li>
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">NovaPivots is not a law firm and does not give immigration advice.</p>
      <SourceNote source={SOURCES.visaGrace} />
    </RuleCard>
  );
}
