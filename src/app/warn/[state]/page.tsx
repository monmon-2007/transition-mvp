import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FreePlanCta, OfficialLinks, PageIntro, PageShell, ReviewLine, SampleDataBanner, Section } from "@/components/distribution/page-kit";
import { HowThisPageWasMade, MonthlyChart, NoticeTable, StateFinalPay, StateUnemployment, WarnLawBlock } from "@/components/distribution/warn/blocks";
import { SeveranceHelp } from "@/components/distribution/warn/SeveranceHelp";
import { getStateNotices, WARN_META } from "@/components/distribution/warn/data";
import { gateContext, hubIndexable, robots } from "@/components/distribution/warn/gates";
import { listed, monthlyCounts, monthsWithNotices } from "@/components/distribution/warn/queries";
import { hubPath, monthPath } from "@/components/distribution/warn/urls";
import { OPEN_WARN_STATES, SHARE_IMAGE } from "@/components/distribution/site";
import { stateBySlug, WARN_STATES } from "@/components/distribution/states";
import { monthLabel } from "@/components/distribution/format";
import { longDate } from "@/lib/rules/format";

type Params = { params: Promise<{ state: string }> };

export const dynamicParams = false;
/** Unemployment maximums change on set dates (see state_ui.json), so rebuild daily. */
export const revalidate = 86400;

export function generateStaticParams() {
  return Object.values(WARN_STATES).map((s) => ({ state: s.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const st = stateBySlug((await params).state);
  if (!st) return {};
  const title = `${st.name} WARN notices and layoff deadlines`;
  const description = `Recent WARN notices in ${st.name}, the state's WARN rules, how to file for unemployment, the final-paycheck rule and local help, each with official sources.`;
  return {
    title,
    description,
    alternates: { canonical: hubPath(st.code) },
    robots: robots(hubIndexable(st.code, gateContext(WARN_META, OPEN_WARN_STATES))),
    openGraph: { title, description, url: hubPath(st.code), images: [SHARE_IMAGE] },
  };
}

export default async function StateHubPage({ params }: Params) {
  const st = stateBySlug((await params).state);
  if (!st) notFound();
  const notices = getStateNotices(st.code);
  const current = listed(notices);
  // The chart ends with the month of the latest data run, so it matches what's in the data.
  const chart = monthlyCounts(notices, new Date(`${WARN_META.generated_on}T00:00:00Z`), 12);
  const months = monthsWithNotices(notices);

  return (
    <PageShell width="4xl">
      <SampleDataBanner show={WARN_META.fixture} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/layoffs" className="hover:text-foreground hover:underline">Layoffs</Link> › {st.name}
      </nav>
      <PageIntro eyebrow={`${st.name} · WARN notices`} title={`${st.name} WARN notices and layoff deadlines`}>
        <p>
          Who must give notice before a layoff in {st.name}, the latest notices, and the deadlines that follow: unemployment, final pay and health coverage,
          with official sources.
        </p>
      </PageIntro>

      <Section id="warn-rules" title={`WARN rules in ${st.name}`}>
        <WarnLawBlock state={st.code} />
        <div className="text-sm">
          <p>Where {st.name} publishes notices:</p>
          <OfficialLinks links={[st.warnList, ...(st.warnArchive ? [st.warnArchive] : [])]} className="mt-1" />
        </div>
      </Section>

      <Section id="latest" title="Latest notices">
        <NoticeTable notices={current.slice(0, 20)} />
        {months.length > 0 && (
          <p className="text-sm text-muted-foreground">
            By month:{" "}
            {months.slice(0, 12).map((m, i) => (
              <span key={m}>
                {i > 0 && " · "}
                <Link href={monthPath(st.code, m)} className="text-primary underline-offset-2 hover:underline">
                  {monthLabel(m)}
                </Link>
              </span>
            ))}
          </p>
        )}
      </Section>

      <SeveranceHelp states={[st.code]} />

      <Section id="by-month" title="Notices per month">
        <MonthlyChart data={chart} stateName={st.name} />
      </Section>

      <Section id="unemployment" title={`Unemployment in ${st.name}`}>
        <StateUnemployment state={st.code} />
      </Section>

      <Section id="final-pay" title={`Final paycheck in ${st.name}`}>
        <StateFinalPay state={st.code} />
      </Section>

      <Section id="local-help" title="Local help">
        <OfficialLinks links={[st.rapidResponse, ...(st.localBoards ? [st.localBoards] : []), st.marketplace]} />
        <p className="text-sm text-muted-foreground">
          State rules on continuing health coverage for smaller employers (&ldquo;mini-COBRA&rdquo;) aren&apos;t shown yet because we haven&apos;t verified them.
        </p>
      </Section>

      <FreePlanCta />
      <HowThisPageWasMade origins={new Set(notices.map((n) => n.origin))} agency={st.agency} states={[st.code]} />
      <p className="text-xs text-muted-foreground">Data last refreshed {longDate(WARN_META.generated_on)}.</p>
      <ReviewLine states={[st.code]} />
    </PageShell>
  );
}
