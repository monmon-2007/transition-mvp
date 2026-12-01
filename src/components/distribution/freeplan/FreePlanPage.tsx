import Link from "next/link";
import { PageIntro, PageShell, PrivacyLine, ReviewLine } from "../page-kit";
import { WARN_STATE_CODES, WARN_STATES, type WarnStateCode } from "../states";
import { buildChecklist } from "./checklist";
import { FreeChecklist } from "./FreeChecklist";

/**
 * Report edge 17: a free path partners can list. Official links only, no pass, pricing or
 * sign-up prompts anywhere on the page.
 */
export function FreePlanPage({ state }: { state: WarnStateCode | null }) {
  const st = state ? WARN_STATES[state] : null;
  const items = buildChecklist(state);
  return (
    <PageShell>
      <style>{`@media print{[data-slot="site-header"],[aria-label="Cookie consent"]{display:none!important}main{padding:0!important}}`}</style>
      <PageIntro eyebrow="Free · printable · official sources only" title={st ? `Layoff deadline checklist for ${st.name}` : "Layoff deadline checklist"}>
        <p>
          The dates that matter in the first weeks after a layoff: unemployment, COBRA, Marketplace enrollment and your final paycheck
          {st ? ` in ${st.name}` : ""}, plus the federal severance and visa periods. Each item links only to official sources.
        </p>
      </PageIntro>

      <nav aria-label="Choose a state" className="space-y-2 print:hidden">
        <p className="text-sm font-medium text-foreground">{st ? "Another state:" : "Get the version for your state:"}</p>
        <ul className="flex flex-wrap gap-2 text-sm">
          {WARN_STATE_CODES.map((code) => (
            <li key={code}>
              <Link
                href={`/free-plan/${WARN_STATES[code].slug}`}
                aria-current={code === state ? "page" : undefined}
                className="inline-block rounded-full border border-border px-3 py-1 text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-primary"
              >
                {WARN_STATES[code].name}
              </Link>
            </li>
          ))}
          {st && (
            <li>
              <Link href="/free-plan" className="inline-block rounded-full border border-border px-3 py-1 text-muted-foreground hover:text-foreground">
                Other states
              </Link>
            </li>
          )}
        </ul>
        {!st && <p className="text-sm text-muted-foreground">For other states, the federal items below apply everywhere; your state labor and unemployment agencies have the rest.</p>}
      </nav>

      <FreeChecklist items={items} state={state} />
      <PrivacyLine />
      <ReviewLine />
      <p className="text-xs text-muted-foreground">
        If your documents give a different date, go by your documents. Free to print and share.
      </p>
    </PageShell>
  );
}
