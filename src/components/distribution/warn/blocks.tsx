import Link from "next/link";
import { RULES_LAST_CHECKED } from "@/lib/deadlines";
import { computeFinalPay, finalPayCopy, finalPayStateSlug } from "@/lib/rules/finalPay";
import { longDate } from "@/lib/rules/format";
import { UI_BENEFITS_SOURCE, UI_FLAGS_SOURCE, uiMaxSource, uiSeveranceSource, uiSummary } from "@/lib/rules/unemployment";
import { warnLaw, warnLawFor, warnProvenance } from "@/lib/rules/warn";
import { ExternalTextLink, SourceNote } from "@/components/rules/RuleCard";
import { Badge } from "@/components/ui/badge";
import { CORRECTIONS_HREF, PASS_PRICE_LINE, reviewFor } from "../site";
import { WARN_STATES, type WarnStateCode } from "../states";
import { OfficialLinks } from "../page-kit";
import { count, longDateText, monthLabel, noticeDateText, shortDateText } from "../format";
import { countyLabel, effectiveDateNote, filingLabel } from "./filings";
import { displayName } from "./names";
import { companyPath, noticePath } from "./urls";
import type { WarnChange, WarnNotice } from "./types";

const STATUS_LABEL: Record<WarnNotice["status"], string> = {
  current: "Current",
  amended: "Amended",
  "no-longer-listed": "No longer listed",
};

export function StatusBadge({ status }: { status: WarnNotice["status"] }) {
  return <Badge variant={status === "no-longer-listed" ? "warning" : status === "amended" ? "outline" : "neutral"}>{STATUS_LABEL[status]}</Badge>;
}

function place(n: Pick<WarnNotice, "city" | "location_as_filed" | "county">): string {
  return n.city ?? n.location_as_filed ?? (n.county ? countyLabel(n.county) : "Location not listed");
}

/** Facts as filed, with the source, first seen, last checked and the amendment caveat. */
export function NoticeFacts({ n, lastChecked }: { n: WarnNotice; lastChecked: string }) {
  const first = n.filings[0];
  const st = WARN_STATES[n.state];
  const rows: [string, React.ReactNode][] = [
    ["Company (as filed)", <>{n.company_as_filed}{n.dba ? <span className="text-muted-foreground"> (doing business as {n.dba})</span> : null}</>],
    ["Location", [n.location_as_filed ?? n.city, n.county ? countyLabel(n.county) : null].filter(Boolean).join(" · ") || "Not listed"],
    ["Employees affected", <>{count(n.employees_affected)}{n.employees_max != null && n.employees_max !== n.employees_affected ? <span className="text-muted-foreground"> (largest count filed: {count(n.employees_max)})</span> : null}</>],
    ["Notice date", noticeDateText(n.notice_date, n.notice_date_precision)],
    [
      "Effective date",
      <>
        {n.effective_date ? longDateText(n.effective_date) : "Not listed"}
        {first && first.effective_date && first.effective_date !== n.effective_date ? (
          <span className="text-muted-foreground"> ({effectiveDateNote(n.filings, longDateText(first.effective_date))})</span>
        ) : null}
      </>,
    ],
    ["Type", n.notice_type ?? "Not listed"],
    ["Status", <StatusBadge key="s" status={n.status} />],
  ];
  return (
    <div className="space-y-3">
      <dl className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[12rem_1fr]">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">
        Source: <ExternalTextLink href={n.source_url}>{n.source_name}</ExternalTextLink>
        {n.origin === "warn-feed" ? " (via WARN Feed, CC BY 4.0)" : ""}. First seen {longDate(n.first_seen)}; last checked {longDate(lastChecked)}. Notices
        can be amended or withdrawn.
        {n.status === "no-longer-listed" && ` ${st.agency} no longer lists this notice; it may have been withdrawn or moved.`}
      </p>
    </div>
  );
}

/** "What WARN means in {state}": W1's rule table, else the federal rule. */
export function WarnLawBlock({ state }: { state: WarnStateCode }) {
  const key = warnLawFor(state);
  const law = warnLaw(key);
  const federal = warnLaw("federal");
  const st = WARN_STATES[state];
  return (
    <div className="space-y-3 text-[15px] leading-relaxed">
      {key !== "federal" ? (
        <dl className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
          {[
            ["Employers covered", law.employerThreshold],
            ["Layoffs covered", law.layoffThreshold],
            ["Advance written notice", `${law.noticeDays} days`],
            ["Law", law.citation],
          ].map(([k, v]) => (
            <div key={k} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[12rem_1fr]">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      ) : state === "TX" ? (
        <p>Employers file federal WARN notices with the state&apos;s dislocated worker unit, which in Texas is the Texas Workforce Commission.</p>
      ) : (
        <p>
          {st.name} also has a state WARN law. {st.agency}&apos;s WARN page explains it; we haven&apos;t verified its thresholds yet, so they aren&apos;t shown here.
        </p>
      )}
      {law.notes?.map((note) => (
        <p key={note} className="text-muted-foreground">
          {note}
        </p>
      ))}
      {law.severance && (
        <p>
          New Jersey&apos;s WARN law requires covered employers to pay severance of one week of pay for each full year of employment, plus four more weeks if
          notice was short. This severance can&apos;t be waived without approval of the NJ Labor Commissioner or a court (N.J.S.A. 34:21-2).
        </p>
      )}
      {law.unresolved && <p className="text-muted-foreground">{law.unresolved}</p>}
      <p>
        The federal WARN Act generally requires {federal.noticeDays} days&apos; written notice from employers with {federal.employerThreshold} before a plant closing or mass
        layoff ({federal.citation}). If the law applies and no exception does, workers can seek back pay and benefits for a notice shortfall, up to 60 days.
        Whether it applies to a particular worker depends on facts like headcount, the site and exceptions; only a court or agency can decide that.
      </p>
      {key !== "federal" && <SourceNote source={warnProvenance(key)} />}
      <SourceNote source={warnProvenance("federal")} />
    </div>
  );
}

/** Local official help: unemployment portal, benefit calculator, Rapid Response, marketplace. */
export function LocalHelp({ state }: { state: WarnStateCode }) {
  const st = WARN_STATES[state];
  const ui = uiSummary(state);
  return (
    <div className="space-y-3">
      <OfficialLinks
        links={[st.unemployment, st.benefitCalculator, st.rapidResponse, ...(st.localBoards ? [st.localBoards] : []), st.marketplace]}
      />
      {ui && (
        <p className="text-sm text-muted-foreground">
          {ui.waitingLine} {ui.closing}
        </p>
      )}
    </div>
  );
}

/** Hub: how to file, the waiting week and the official calculator (report edge 10 copy). */
export function StateUnemployment({ state }: { state: WarnStateCode }) {
  const st = WARN_STATES[state];
  const ui = uiSummary(state);
  if (!ui) return null;
  const maxSource = uiMaxSource(state);
  const severanceSource = uiSeveranceSource(state);
  return (
    <div className="space-y-3 text-[15px] leading-relaxed">
      <p>
        {ui.severanceSentence} {ui.noticeSentence} {ui.maxSentence} {ui.waitingLine} File here:{" "}
        <ExternalTextLink href={st.unemployment.url}>{st.unemployment.label}</ExternalTextLink>. {ui.closing}
      </p>
      <p className="text-sm text-muted-foreground">{ui.flagsAsOf}</p>
      <p className="text-sm">
        Official calculator: <ExternalTextLink href={st.benefitCalculator.url}>{st.benefitCalculator.label}</ExternalTextLink>
        {st.benefitCalculator.note ? <span className="text-muted-foreground"> {st.benefitCalculator.note}</span> : null}
      </p>
      {maxSource && <SourceNote source={maxSource} prefix="Maximum weekly benefit" />}
      {severanceSource && <SourceNote source={severanceSource} prefix="Severance and unemployment" />}
      <SourceNote source={UI_BENEFITS_SOURCE} />
      <SourceNote source={UI_FLAGS_SOURCE} />
    </div>
  );
}

/** Hub: the state's final-pay rule (report edge 21 copy), with its source tier. */
export function StateFinalPay({ state }: { state: WarnStateCode }) {
  const fp = computeFinalPay(state, { lastDay: new Date(Date.UTC(2027, 0, 15)) });
  if (!fp) return null;
  const copy = finalPayCopy(fp);
  return (
    <div className="space-y-3 text-[15px] leading-relaxed">
      <p>
        In {fp.stateName}, wages for an involuntary separation are generally due {fp.ruleText}.{copy.vacation ? ` ${copy.vacation}` : ""}
        {copy.penalty ? ` ${copy.penalty}` : ""}
      </p>
      <p>
        {copy.contactPrefix} <ExternalTextLink href={fp.wageClaim.url}>{fp.wageClaim.label}</ExternalTextLink>.
      </p>
      <p>
        <Link href={`/tools/final-paycheck-deadline/${finalPayStateSlug(state)}`} className="font-medium text-primary underline underline-offset-2">
          {fp.stateName} final paycheck law: work out your date
        </Link>
      </p>
      <SourceNote source={fp.provenance} />
    </div>
  );
}

export function HowThisPageWasMade({
  origins,
  agency,
  states,
  layoffsFyiUrl,
}: {
  origins: Set<WarnNotice["origin"]>;
  agency: string;
  /** The states whose rules the page is about, for the reviewer line. */
  states: readonly WarnStateCode[];
  layoffsFyiUrl?: string | null;
}) {
  const review = reviewFor(states);
  const credits = [
    ...(origins.has("warn-feed") ? ["WARN Feed (CC BY 4.0)"] : []),
    agency,
    ...(layoffsFyiUrl ? ["layoffs.fyi where noted"] : []),
  ];
  return (
    <section aria-labelledby="made-heading" className="space-y-2 rounded-xl border border-dashed border-input bg-muted/40 p-5 text-sm">
      <h2 id="made-heading" className="font-semibold text-foreground">
        How this page was made
      </h2>
      <p className="text-muted-foreground">
        Automated from public WARN data, refreshed daily from the state&apos;s own notice list, with no AI-written text. The dates come from the rules each one
        cites. {review ? `Rules reviewed by ${review.name} on ${longDate(review.date)}.` : `Rules last checked ${longDate(RULES_LAST_CHECKED)}.`}
      </p>
      <p className="text-muted-foreground">
        Credit: {credits.join(", ")}
        {layoffsFyiUrl ? (
          <>
            {" "}(<ExternalTextLink href={layoffsFyiUrl}>layoffs.fyi</ExternalTextLink>)
          </>
        ) : null}
        . Company names are shown as filed, without logos, with a better-known name in brackets for some. We link to the agency&apos;s notices rather than copying its files.
      </p>
      <p className="text-muted-foreground">
        Spot an error?{" "}
        <Link href={CORRECTIONS_HREF} className="font-medium text-primary underline-offset-2 hover:underline">
          Send a correction
        </Link>{" "}
        and include this page&apos;s address.
      </p>
    </section>
  );
}

const CHANGE_LABEL: Record<WarnChange["kind"], string> = {
  added: "First listed",
  amended: "Amended notice filed",
  updated: "Details changed at the source",
  "no-longer-listed": "No longer listed by the state",
  relisted: "Listed again",
  removed: "Removed",
};

const FIELD_LABEL: Record<string, string> = {
  employees_affected: "employees",
  effective_date: "effective date",
  notice_date: "notice date",
  notice_type: "type",
  location_as_filed: "location",
  company_as_filed: "company name",
};

function fieldText(v: unknown): string {
  if (v == null || v === "") return "none";
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? shortDateText(v) : String(v);
}

export function ChangeHistory({ n, changes }: { n: WarnNotice; changes: WarnChange[] }) {
  return (
    <div className="space-y-4 text-sm">
      <div className="space-y-2">
        <h3 className="font-medium text-foreground">Filings</h3>
        <ol className="space-y-2">
          {n.filings.map((f, i) => (
            <li key={i} className="rounded-md border border-border bg-card px-3 py-2">
              <span className="font-medium text-foreground">{filingLabel(f, i)}</span>
              <span className="text-muted-foreground">
                {" "}· filed {noticeDateText(f.notice_date, f.notice_date_precision)} · effective {f.effective_date ? longDateText(f.effective_date) : "not listed"} ·{" "}
                {count(f.employees_affected)} employees{f.notice_type ? ` · ${f.notice_type}` : ""}{f.site_address ? ` · ${f.site_address}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {changes.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium text-foreground">Changes we recorded</h3>
          <ul className="space-y-1 text-muted-foreground">
            {changes.map((c, i) => (
              <li key={`${c.date}-${c.kind}-${i}`}>
                <span className="font-mono text-xs tabular-nums">{shortDateText(c.date)}</span> · {CHANGE_LABEL[c.kind]}
                {c.fields
                  ? `: ${Object.entries(c.fields)
                      .filter(([k]) => FIELD_LABEL[k])
                      .map(([k, [from, to]]) => `${FIELD_LABEL[k]} ${fieldText(from)} → ${fieldText(to)}`)
                      .join("; ")}`
                  : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** A plain list of notices: company, place, count, dates and status. */
export function NoticeTable({ notices, showCompany = true, showState = false }: { notices: WarnNotice[]; showCompany?: boolean; showState?: boolean }) {
  if (notices.length === 0) return <p className="text-sm text-muted-foreground">No notices in this list yet.</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            {showCompany && <th className="px-3 py-2 font-medium">Company</th>}
            <th className="px-3 py-2 font-medium">Location</th>
            <th className="px-3 py-2 text-right font-medium">Employees</th>
            <th className="px-3 py-2 font-medium">Notice date</th>
            <th className="px-3 py-2 font-medium">Effective</th>
            <th className="px-3 py-2 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {notices.map((n) => (
            <tr key={n.notice_id}>
              {showCompany && (
                <td className="px-3 py-2">
                  <Link href={noticePath(n)} className="font-medium text-primary underline-offset-2 hover:underline">
                    {displayName(n.company_canonical)}
                  </Link>
                </td>
              )}
              <td className="px-3 py-2 text-foreground">
                {!showCompany ? (
                  <Link href={noticePath(n)} className="font-medium text-primary underline-offset-2 hover:underline">
                    {place(n)}
                  </Link>
                ) : (
                  place(n)
                )}
                {showState && <span className="text-muted-foreground">, {n.state}</span>}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">{count(n.employees_affected)}</td>
              <td className="px-3 py-2 font-mono text-xs tabular-nums">
                {n.notice_date ? (n.notice_date_precision === "month" ? monthLabel(n.notice_date.slice(0, 7)) : shortDateText(n.notice_date)) : "—"}
              </td>
              <td className="px-3 py-2 font-mono text-xs tabular-nums">{n.effective_date ? shortDateText(n.effective_date) : "—"}</td>
              <td className="px-3 py-2">
                <StatusBadge status={n.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Notices filed per month: an SVG bar chart with the numbers in a table beside it. */
export function MonthlyChart({ data, stateName }: { data: { month: string; notices: number; employees: number }[]; stateName: string }) {
  const max = Math.max(1, ...data.map((d) => d.notices));
  const w = 640;
  const h = 160;
  const gap = 6;
  const bar = (w - gap * (data.length - 1)) / data.length;
  const total = data.reduce((s, d) => s + d.notices, 0);
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h + 22}`} role="img" aria-label={`WARN notices filed in ${stateName} per month: ${total} in the last ${data.length} months`} className="w-full">
        {data.map((d, i) => {
          const bh = d.notices === 0 ? 0 : Math.max(3, (d.notices / max) * h);
          const x = i * (bar + gap);
          return (
            <g key={d.month}>
              <rect x={x} y={h - bh} width={bar} height={bh} rx={3} className="fill-primary" />
              {d.notices > 0 && (
                <text x={x + bar / 2} y={h - bh - 4} textAnchor="middle" className="fill-foreground text-[11px] font-mono">
                  {d.notices}
                </text>
              )}
              <text x={x + bar / 2} y={h + 16} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                {monthLabel(d.month).slice(0, 3)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-xs text-muted-foreground">
        Notices by the month they were filed, in our data for {stateName}. Filings by one company for the same place within 30 days count as one notice.
      </figcaption>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show the numbers</summary>
        <table className="mt-2 text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="pr-6 font-medium">Month</th>
              <th className="pr-6 text-right font-medium">Notices</th>
              <th className="text-right font-medium">Employees listed</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month}>
                <td className="pr-6">{monthLabel(d.month)}</td>
                <td className="pr-6 text-right font-mono tabular-nums">{d.notices}</td>
                <td className="text-right font-mono tabular-nums">{d.employees.toLocaleString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** The paid pass, below the fold and without urgency (report edge 19). */
export function PassMention() {
  return (
    <p className="text-sm text-muted-foreground">
      If you were offered a severance agreement, NovaPivots&apos; Severance Pass explains each clause of your own agreement and prepares questions for a lawyer:{" "}
      {PASS_PRICE_LINE}.{" "}
      <Link href="/pricing" className="font-medium text-primary underline-offset-2 hover:underline">
        What&apos;s included
      </Link>
    </p>
  );
}

export function CompanyLink({ slug, name }: { slug: string; name: string }) {
  return (
    <Link href={companyPath(slug)} className="font-medium text-primary underline-offset-2 hover:underline">
      {name}
    </Link>
  );
}
