import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { FreePlanCta, PageShell, ReviewLine, SampleDataBanner, Section } from "@/components/distribution/page-kit";
import { ChangeHistory, HowThisPageWasMade, LocalHelp, NoticeFacts, PassMention, WarnLawBlock } from "@/components/distribution/warn/blocks";
import { GroupFacts } from "@/components/distribution/warn/GroupFacts";
import { groupFactsFor } from "@/components/distribution/warn/layoffGroups";
import { SeveranceHelp } from "@/components/distribution/warn/SeveranceHelp";
import { NoticeDates } from "@/components/distribution/warn/NoticeDates";
import { ShareBlock } from "@/components/distribution/share/ShareBlock";
import { getLastChecked, getNotice, getNoticeChanges, WARN_DATA, WARN_META } from "@/components/distribution/warn/data";
import { gateContext, noticeIndexable, robots } from "@/components/distribution/warn/gates";
import { displayName } from "@/components/distribution/warn/names";
import { companyPath, hubPath, noticePath, planHref } from "@/components/distribution/warn/urls";
import { absoluteUrl, CALCULATOR_PRIVACY_LINE, OPEN_WARN_STATES } from "@/components/distribution/site";
import { WARN_STATES } from "@/components/distribution/states";
import { count, longDateText } from "@/components/distribution/format";

type Params = { params: Promise<{ company: string; notice: string }> };

export const dynamicParams = true;

/** Pre-render the pages that can be indexed; the rest render on first request. */
export function generateStaticParams() {
  const ctx = gateContext(WARN_META, OPEN_WARN_STATES);
  return WARN_DATA.notices.filter((n) => noticeIndexable(n, ctx)).map((n) => ({ company: n.company_slug, notice: n.url_key }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { company, notice } = await params;
  const found = getNotice(company, notice);
  if (!found) return { robots: robots(false) };
  const n = found.notice;
  const st = WARN_STATES[n.state];
  const name = displayName(n.company_canonical);
  const effective = n.effective_date ? `, effective ${longDateText(n.effective_date)}` : "";
  const title = `${name} WARN notice in ${st.name}${effective}`;
  const description = `${name} filed a WARN notice${n.employees_affected != null ? ` for ${count(n.employees_affected)} people` : ""}${effective}. The COBRA, unemployment, final-pay and visa deadlines that follow, with official sources.`;
  return {
    title,
    description,
    alternates: { canonical: noticePath(n) },
    robots: robots(noticeIndexable(n, gateContext(WARN_META, OPEN_WARN_STATES))),
    openGraph: { title, description, url: noticePath(n), type: "article" },
  };
}

export default async function NoticePage({ params }: Params) {
  const { company, notice } = await params;
  const found = getNotice(company, notice);
  if (!found) notFound();
  if (found.redirect) permanentRedirect(noticePath(found.notice));
  const n = found.notice;
  const st = WARN_STATES[n.state];
  const name = displayName(n.company_canonical);
  const url = absoluteUrl(noticePath(n));
  const group = groupFactsFor(n);
  const place = n.city ?? n.location_as_filed ?? st.name;

  return (
    <PageShell width="4xl">
      <SampleDataBanner show={WARN_META.fixture} />

      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/layoffs" className="hover:text-foreground hover:underline">Layoffs</Link> ›{" "}
        <Link href={companyPath(n.company_slug)} className="hover:text-foreground hover:underline">{name}</Link> ›{" "}
        <Link href={hubPath(n.state)} className="hover:text-foreground hover:underline">{st.name}</Link>
      </nav>

      <header className="space-y-2">
        <p className="text-sm font-medium text-primary">WARN notice · {st.name}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
          {name} WARN notice: {count(n.employees_affected)} people in {place}
        </h1>
        <p className="text-lg text-muted-foreground">
          {n.effective_date ? `Effective ${longDateText(n.effective_date)}. ` : ""}The deadlines that follow for people in this layoff, each with its official source.
        </p>
      </header>

      <Section id="facts" title="The notice, as filed">
        <NoticeFacts n={n} lastChecked={getLastChecked(n)} />
      </Section>

      {group && <GroupFacts facts={group} />}

      <SeveranceHelp states={[n.state]} />

      <Section id="dates" title="Your dates if you're affected">
        <NoticeDates state={n.state} stateName={st.name} effectiveDate={n.effective_date} groupDay={group ? { name: group.shortName, date: group.lastDay } : undefined} />
        <p className="text-xs text-muted-foreground">{CALCULATOR_PRIVACY_LINE}</p>
      </Section>

      <Section id="warn" title={`What WARN means in ${st.name}`}>
        <WarnLawBlock state={n.state} />
      </Section>

      <Section id="help" title={`Official help in ${st.name}`}>
        <LocalHelp state={n.state} />
      </Section>

      <FreePlanCta href={planHref(n)} title="Make my free plan">
        Your full deadline list, starting from this notice&apos;s date: severance, COBRA, unemployment, final pay, equity and visa. No account needed.
      </FreePlanCta>

      <ShareBlock url={url} title={`${name} WARN notice`} facts={{ company: name, employees: n.employees_affected, effectiveDate: n.effective_date }} />

      <HowThisPageWasMade origins={new Set([n.origin])} agency={st.agency} states={[n.state]} layoffsFyiUrl={n.layoffsfyi?.url} />

      <Section id="history" title="Change history">
        <ChangeHistory n={n} changes={getNoticeChanges(n)} />
      </Section>

      <ReviewLine states={[n.state]} />
      <PassMention />
    </PageShell>
  );
}
