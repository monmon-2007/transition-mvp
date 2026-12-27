/**
 * The partner-friendly free checklist (report edge 17): COBRA, unemployment filing,
 * Marketplace enrollment and final-pay dates, plus the federal severance and visa periods.
 * Official links only, no sales pitch. Serializable, so the client can fill in dates.
 */

import { VISA_RULES_CHECKED } from "@/lib/rules/visaStatus";
import { computeFinalPay, finalPayCopy } from "@/lib/rules/finalPay";
import { longDate } from "@/lib/rules/format";
import { secondaryLine } from "@/lib/rules/provenance";
import { uiSummary } from "@/lib/rules/unemployment";
import { FEDERAL_LINKS, WARN_STATES, type OfficialLink, type WarnStateCode } from "../states";

export type ChecklistItem = {
  key: string;
  title: string;
  /** The rule in plain words, with its citation. */
  rule: string;
  /** Extra lines (waiting week, tier caveats). */
  notes: string[];
  links: OfficialLink[];
  /** Engine deadline ids whose date fills "Your date". */
  engineIds: string[];
};

export function buildChecklist(code: WarnStateCode | null): ChecklistItem[] {
  const st = code ? WARN_STATES[code] : null;
  const ui = code ? uiSummary(code) : null;
  const fp = code ? computeFinalPay(code, { lastDay: new Date(Date.UTC(2027, 0, 15)) }) : null;
  const fpCopy = fp ? finalPayCopy(fp) : null;

  const items: ChecklistItem[] = [
    {
      key: "unemployment",
      title: "File for unemployment",
      rule: "There's no single legal deadline, but most states pay from the week you file, not your last day, so file within a week of your last day. Report any severance; the state decides eligibility, so file even if you received severance.",
      notes: ui ? [ui.waitingLine] : [],
      links: st ? [st.unemployment, st.benefitCalculator] : [],
      engineIds: ["income-unemployment"],
    },
    {
      key: "cobra",
      title: "Decide on COBRA",
      rule: "You have at least 60 days to elect COBRA, counted from the later of the day your coverage ends and the day you get the election notice (29 U.S.C. § 1165). The first payment is due 45 days after you elect (29 U.S.C. § 1162(3)). Use the date on your election notice.",
      notes: [],
      links: [FEDERAL_LINKS.cobra, FEDERAL_LINKS.cobraFaq],
      engineIds: ["health-cobra-election"],
    },
    {
      key: "marketplace",
      title: "Enroll in a Marketplace plan, if you want one",
      rule: "Losing job-based coverage opens a 60-day Special Enrollment Period, counted from the last day of your old coverage (45 C.F.R. § 155.420). While you're enrolled in COBRA, you can't get Marketplace premium savings.",
      notes: [],
      links: [...(st ? [st.marketplace] : []), FEDERAL_LINKS.marketplaceSep],
      engineIds: ["health-marketplace"],
    },
  ];

  if (fp && fpCopy && st) {
    const secondary = secondaryLine(fp.provenance);
    items.push({
      key: "final-pay",
      title: "Check your final paycheck",
      rule: `In ${fp.stateName}, wages for an involuntary separation are generally due ${fp.ruleText} (${fp.provenance.citation}).${fpCopy.vacation ? ` ${fpCopy.vacation}` : ""}`,
      notes: [...(fpCopy.penalty ? [fpCopy.penalty] : []), ...(secondary ? [secondary] : [])],
      links: [
        { label: fp.provenance.label, url: fp.provenance.url, verifiedOn: fp.provenance.verifiedOn },
        { label: `If it doesn't arrive: ${fp.wageClaim.label}`, url: fp.wageClaim.url, verifiedOn: fp.provenance.verifiedOn },
      ],
      engineIds: ["pay.final-paycheck"],
    });
  } else {
    items.push({
      key: "final-pay",
      title: "Check your final paycheck",
      rule: "Federal law doesn't require immediate final pay, but many states set a deadline. Your state labor department can tell you yours.",
      notes: [],
      links: [FEDERAL_LINKS.lastPaycheck],
      engineIds: [],
    });
  }

  items.push(
    {
      key: "severance",
      title: "If you're 40 or older and were offered severance",
      rule: "Federal law gives at least 21 days to consider a release of age-discrimination claims, or 45 days in a group layoff, and 7 days after signing to revoke (29 U.S.C. § 626(f)). Your agreement may give more time.",
      notes: [],
      links: [FEDERAL_LINKS.owbpaStatute, FEDERAL_LINKS.owbpaRegulation],
      engineIds: ["severance-review-period"],
    },
    {
      key: "visa",
      title: "If you're on an H-1B, L-1, O-1, TN or E visa",
      rule: `Under the current rule, up to 60 days after your last day, or until your authorized stay ends if sooner, once per authorization period (8 C.F.R. § 214.1(l)(2)). DHS proposed ending this grace period in September 2026; as of ${longDate(VISA_RULES_CHECKED)}, it is a proposal, not a final rule. An immigration attorney or a DOJ-accredited representative can advise you.`,
      notes: [],
      links: [FEDERAL_LINKS.graceRule, FEDERAL_LINKS.graceProposal],
      engineIds: ["immigration-grace-period"],
    },
  );

  if (st) {
    items.push({
      key: "local-help",
      title: "Get free local help",
      rule: "Rapid Response teams and local workforce boards run free sessions on unemployment, health coverage and job search after layoffs.",
      notes: [],
      links: [st.rapidResponse, ...(st.localBoards ? [st.localBoards] : [])],
      engineIds: [],
    });
  }
  return items;
}
