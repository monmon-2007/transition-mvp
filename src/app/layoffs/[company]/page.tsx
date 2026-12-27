import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FreePlanCta, PageIntro, PageShell, ReviewLine, SampleDataBanner, Section } from "@/components/distribution/page-kit";
import { HowThisPageWasMade, NoticeTable } from "@/components/distribution/warn/blocks";
import { SeveranceHelp } from "@/components/distribution/warn/SeveranceHelp";
import { ShareBlock } from "@/components/distribution/share/ShareBlock";
import { getCompany, getCompanyNotices, WARN_DATA, WARN_META } from "@/components/distribution/warn/data";
import { companyIndexable, gateContext, robots } from "@/components/distribution/warn/gates";
import { displayName } from "@/components/distribution/warn/names";
import { listed } from "@/components/distribution/warn/queries";
import { companyPath, hubPath } from "@/components/distribution/warn/urls";
import { absoluteUrl, OPEN_WARN_STATES } from "@/components/distribution/site";
import { WARN_STATES } from "@/components/distribution/states";
import { plural } from "@/components/distribution/format";

type Params = { params: Promise<{ company: string }> };

export const dynamicParams = true;

export function generateStaticParams() {
  const ctx = gateContext(WARN_META, OPEN_WARN_STATES);
  return WARN_DATA.companies
    .filter((c) => companyIndexable(WARN_DATA.notices.filter((n) => n.company_slug === c.company_slug), ctx))
    .map((c) => ({ company: c.company_slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { company } = await params;
  const c = getCompany(company);
  if (!c) return { robots: robots(false) };
  const name = displayName(c.company_canonical);
  const notices = getCompanyNotices(company);
  const states = c.states.map((s) => WARN_STATES[s].name).join(", ");
  const title = `${name} layoffs: WARN notices in ${states}`;
  const description = `${plural(c.notice_count, "WARN notice")} from ${name} in ${states}, each with the COBRA, unemployment, final-pay and visa deadlines that follow and official sources.`;
  return {
    title,
    description,
    alternates: { canonical: companyPath(c.company_slug) },
    robots: robots(companyIndexable(notices, gateContext(WARN_META, OPEN_WARN_STATES))),
    openGraph: { title, description, url: companyPath(c.company_slug) },
  };
}

export default async function CompanyPage({ params }: Params) {
  const { company } = await params;
  const c = getCompany(company);
  if (!c) notFound();
  const name = displayName(c.company_canonical);
  const notices = getCompanyNotices(company);
  const current = listed(notices);
  const latest = current[0] ?? notices[0];
  const withdrawn = notices.filter((n) => n.status === "no-longer-listed");

  return (
    <PageShell width="4xl">
      <SampleDataBanner show={WARN_META.fixture} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/layoffs" className="hover:text-foreground hover:underline">Layoffs</Link> › {name}
      </nav>
      <PageIntro eyebrow="WARN notices" title={`${name} layoffs: WARN notices`}>
        <p>
          {plural(c.notice_count, "notice")} filed in {c.states.map((s) => WARN_STATES[s].name).join(" and ")}. Each notice page lists the dates that apply to
          people in that layoff, with official sources.
        </p>
        {c.names_as_filed.length > 0 && <p className="text-sm">Filed as: {c.names_as_filed.join("; ")}</p>}
      </PageIntro>

      <Section id="notices" title="Notices">
        <NoticeTable notices={current} showCompany={false} showState />
        {withdrawn.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">No longer listed by the state (they may have been withdrawn):</p>
            <NoticeTable notices={withdrawn} showCompany={false} showState />
          </div>
        )}
      </Section>

      <SeveranceHelp states={c.states} />

      <Section id="states" title="State pages">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {c.states.map((s) => (
            <li key={s}>
              <Link href={hubPath(s)} className="font-medium text-primary underline-offset-2 hover:underline">
                WARN notices in {WARN_STATES[s].name}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <FreePlanCta />

      {latest && (
        <ShareBlock
          url={absoluteUrl(companyPath(c.company_slug))}
          title={`${name} WARN notices`}
          facts={{ company: name, employees: latest.employees_affected, effectiveDate: latest.effective_date }}
        />
      )}

      <HowThisPageWasMade
        origins={new Set(notices.map((n) => n.origin))}
        agency={c.states.map((s) => WARN_STATES[s].agency).join(", ")}
        states={c.states}
        layoffsFyiUrl={c.layoffsfyi?.url}
      />
      <ReviewLine states={c.states} />
    </PageShell>
  );
}
