import type { Metadata } from "next";
import Link from "next/link";
import { FreePlanCta, PageIntro, PageShell, ReviewLine, SampleDataBanner, Section } from "@/components/distribution/page-kit";
import { HowThisPageWasMade, NoticeTable } from "@/components/distribution/warn/blocks";
import { SeveranceHelp } from "@/components/distribution/warn/SeveranceHelp";
import { allNotices, WARN_META } from "@/components/distribution/warn/data";
import { gateContext, indexPageIndexable, robots } from "@/components/distribution/warn/gates";
import { listed } from "@/components/distribution/warn/queries";
import { hubPath } from "@/components/distribution/warn/urls";
import { OPEN_WARN_STATES } from "@/components/distribution/site";
import { stateByCode, WARN_STATE_CODES, WARN_STATES } from "@/components/distribution/states";
import { longDate } from "@/lib/rules/format";
import { cn } from "@/lib/utils";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const LIMIT = 50;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).some((k) => !k.startsWith("utm_"));
  return {
    title: "Layoffs: WARN notices with the deadlines they trigger",
    description:
      "Recent WARN layoff notices in California, New York, Texas, Washington, New Jersey and Illinois. Each notice page lists the COBRA, unemployment, final-pay and visa deadlines that follow, with official sources.",
    alternates: { canonical: "/layoffs" },
    // Report edge 19: /layoffs is indexed; filter combinations are noindex,follow.
    robots: robots(indexPageIndexable(filtered, gateContext(WARN_META, OPEN_WARN_STATES))),
  };
}

export default async function LayoffsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const stateParam = typeof sp.state === "string" ? sp.state : null;
  const state = stateByCode(stateParam);
  const notices = listed(allNotices()).filter((n) => !state || n.state === state.code);
  const shown = notices.slice(0, LIMIT);

  return (
    <PageShell width="5xl">
      <SampleDataBanner show={WARN_META.fixture} />
      <PageIntro eyebrow="Public WARN notices" title="Layoffs: WARN notices with the deadlines they trigger">
        <p>
          Employers file WARN notices before many layoffs and closures. Each notice here links to a page with the dates that follow for the people it
          covers: COBRA, unemployment, final pay and visa, each with its official source.
        </p>
      </PageIntro>

      <Section id="states" title="By state">
        <ul className="grid gap-2 sm:grid-cols-3">
          {WARN_STATE_CODES.map((code) => (
            <li key={code}>
              <Link href={hubPath(code)} className="block rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground hover:border-primary/40 hover:text-primary">
                {WARN_STATES[code].name}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="latest" title={state ? `Latest notices in ${state.name}` : "Latest notices"}>
        <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label="Filter by state">
          <Link href="/layoffs" className={cn("rounded-full border px-3 py-1", !state ? "border-primary text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
            All six states
          </Link>
          {WARN_STATE_CODES.map((code) => (
            <Link
              key={code}
              href={`/layoffs?state=${code.toLowerCase()}`}
              className={cn("rounded-full border px-3 py-1", state?.code === code ? "border-primary text-primary" : "border-border text-muted-foreground hover:text-foreground")}
            >
              {code}
            </Link>
          ))}
        </div>
        <NoticeTable notices={shown} showState={!state} />
        {notices.length > LIMIT && (
          <p className="text-sm text-muted-foreground">
            Showing the {LIMIT} newest of {notices.length.toLocaleString("en-US")}. Each state page has monthly lists.
          </p>
        )}
      </Section>

      <SeveranceHelp states={state ? [state.code] : WARN_STATE_CODES} />

      <FreePlanCta />
      <HowThisPageWasMade origins={new Set(notices.map((n) => n.origin))} agency="the six state agencies listed on each notice" states={WARN_STATE_CODES} />
      <p className="text-xs text-muted-foreground">Data last refreshed {longDate(WARN_META.generated_on)}.</p>
      <ReviewLine states={WARN_STATE_CODES} />
    </PageShell>
  );
}
