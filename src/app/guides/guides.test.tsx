import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GUIDE_LIST, guidePath } from "@/components/distribution/guides";
import { TOOL_LIST, toolPath } from "@/components/distribution/calculators/registry";
import { NEVER_SAY } from "@/lib/severance/copy";
import AfterALayoffPage from "./what-to-do-after-a-layoff/page";
import SeveranceOfferPage from "./is-my-severance-offer-fair/page";
import CobraVsMarketplacePage from "@/app/tools/cobra-vs-marketplace/page";
import SavingsRunwayCalculatorPage from "@/app/tools/savings-runway-calculator/page";
import ExampleAgreementPage from "@/app/example-severance-agreement/page";
import { AGREEMENT_START_HREF, EXAMPLE_PATH } from "@/lib/severance/startLink";

const PAGES = {
  "what-to-do-after-a-layoff": <AfterALayoffPage />,
  "is-my-severance-offer-fair": <SeveranceOfferPage />,
  "cobra-vs-marketplace": <CobraVsMarketplacePage />,
  "savings-runway-calculator": <SavingsRunwayCalculatorPage />,
  "example-severance-agreement": <ExampleAgreementPage />,
};

const html = (page: React.ReactElement) => renderToStaticMarkup(page);
const text = (page: React.ReactElement) => html(page).replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

/** The same judgments the severance copy may not contain (see w2copy.test.ts). */
const VERDICT =
  /\b(risky|red flags?|unfair|overly broad|generous|below market|good deal|bad deal|you should|should (not )?sign|don't sign|(is|are) (not )?(un)?enforceable|standard (term|clause|agreement))\b/i;

describe("public guides and money calculators", () => {
  it.each(Object.entries(PAGES))("%s gives no verdicts and says it's general information", (_, page) => {
    const t = text(page);
    expect(t).not.toMatch(VERDICT);
    for (const banned of NEVER_SAY) expect(t).not.toMatch(banned);
    expect(t).toContain("General information, not legal advice.");
  });

  it("links only to pages that exist", () => {
    const known = new Set<string>([
      "/plan", "/pricing", "/free-plan", "/trust", "/tools/final-paycheck-deadline", EXAMPLE_PATH, AGREEMENT_START_HREF,
      ...TOOL_LIST.map((t) => toolPath(t.slug)),
      ...GUIDE_LIST.map((g) => guidePath(g.slug)),
    ]);
    for (const page of Object.values(PAGES)) {
      for (const [, href] of html(page).matchAll(/href="(\/[^"]*)"/g)) expect(known, href).toContain(href.replaceAll("&amp;", "&"));
    }
  });

  it("labels the example as made up and says what is free", () => {
    const t = text(PAGES["example-severance-agreement"]);
    expect(t).toContain("The company, the person and the terms are made up");
    expect(t).toContain("The free preview explains 2 of them.");
    expect(t).toContain("doesn't tell you whether an offer is fair or whether to sign");
  });

  it("says plainly that a lawyer, not this page, answers whether an offer is fair", () => {
    const t = text(PAGES["is-my-severance-offer-fair"]);
    expect(t).toContain("it's a question for an employment lawyer");
    expect(t).toContain("doesn't say whether the offer is fair or whether to sign");
  });
});
