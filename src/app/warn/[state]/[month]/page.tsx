import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro, PageShell, SampleDataBanner } from "@/components/distribution/page-kit";
import { NoticeTable } from "@/components/distribution/warn/blocks";
import { getStateNotices, WARN_META } from "@/components/distribution/warn/data";
import { robots } from "@/components/distribution/warn/gates";
import { monthsWithNotices, noticesInMonth } from "@/components/distribution/warn/queries";
import { hubPath, isMonthParam, monthPath } from "@/components/distribution/warn/urls";
import { stateBySlug } from "@/components/distribution/states";
import { monthLabel, plural } from "@/components/distribution/format";

type Params = { params: Promise<{ state: string; month: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { state, month } = await params;
  const st = stateBySlug(state);
  if (!st || !isMonthParam(month)) return { robots: robots(false) };
  return {
    title: `${st.name} WARN notices filed in ${monthLabel(month)}`,
    alternates: { canonical: monthPath(st.code, month) },
    // Report edge 19: month archives are noindex,follow.
    robots: robots(false),
  };
}

export default async function StateMonthPage({ params }: Params) {
  const { state, month } = await params;
  const st = stateBySlug(state);
  if (!st || !isMonthParam(month)) notFound();
  const all = getStateNotices(st.code);
  const notices = noticesInMonth(all, month);
  const months = monthsWithNotices(all);
  const i = months.indexOf(month);
  const newer = i > 0 ? months[i - 1] : null;
  const older = i >= 0 && i < months.length - 1 ? months[i + 1] : null;

  return (
    <PageShell width="4xl">
      <SampleDataBanner show={WARN_META.fixture} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/layoffs" className="hover:text-foreground hover:underline">Layoffs</Link> ›{" "}
        <Link href={hubPath(st.code)} className="hover:text-foreground hover:underline">{st.name}</Link> › {monthLabel(month)}
      </nav>
      <PageIntro eyebrow={`${st.name} · WARN notices`} title={`${st.name} WARN notices filed in ${monthLabel(month)}`}>
        <p>{plural(notices.length, "notice")} by notice date, including amended notices and notices the state no longer lists.</p>
      </PageIntro>
      <NoticeTable notices={notices} />
      <nav aria-label="Other months" className="flex justify-between text-sm">
        {older ? (
          <Link href={monthPath(st.code, older)} className="font-medium text-primary underline-offset-2 hover:underline">
            ← {monthLabel(older)}
          </Link>
        ) : (
          <span />
        )}
        {newer && (
          <Link href={monthPath(st.code, newer)} className="font-medium text-primary underline-offset-2 hover:underline">
            {monthLabel(newer)} →
          </Link>
        )}
      </nav>
    </PageShell>
  );
}
