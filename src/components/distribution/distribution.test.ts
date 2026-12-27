import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { coreEntries, SITEMAP_IDS, sitemapFor, stateEntries } from "./sitemaps";
import { SAMPLE_DATA } from "./warn/__fixtures__/sample";
import type { GateContext } from "./warn/gates";
import { ogTagline, sharePrefill, SHARE_HEADING, whatsAppShareUrl } from "./share/share";
import { buildChecklist } from "./freeplan/checklist";
import { WARN_STATE_CODES } from "./states";
import { PASS_PRICE_LINE } from "./site";

const fixtureCtx: GateContext = { fixture: true, anyOpen: false, stateReady: () => true };
const liveCtx: GateContext = { fixture: false, anyOpen: true, stateReady: () => true };
const urls = (entries: { url: string }[]) => entries.map((e) => e.url);

describe("sitemaps", () => {
  it("has a core sitemap and one per state", () => {
    expect(SITEMAP_IDS).toEqual(["core", "warn-ca", "warn-ny", "warn-tx", "warn-wa", "warn-nj", "warn-il"]);
  });

  it("lists calculators but no WARN pages while the data is fixture data", () => {
    const core = urls(coreEntries(SAMPLE_DATA, fixtureCtx));
    expect(core).toContain("https://www.novapivots.com/tools/cobra-deadline-calculator");
    expect(core).toContain("https://www.novapivots.com/free-plan");
    for (const path of ["tools/savings-runway-calculator", "tools/cobra-vs-marketplace", "guides/what-to-do-after-a-layoff", "guides/is-my-severance-offer-fair", "guides/new-york-severance-agreement", "example-severance-agreement"]) {
      expect(core).toContain(`https://www.novapivots.com/${path}`);
    }
    expect(core.some((u) => u.includes("/layoffs") || u.includes("/warn/"))).toBe(false);
    expect(core.some((u) => u.includes("/embed/"))).toBe(false);
    for (const code of WARN_STATE_CODES) expect(stateEntries(code, SAMPLE_DATA, fixtureCtx)).toEqual([]);
  });

  it("lists only gate-passing notice and company pages once the data is live", () => {
    const ca = sitemapFor("warn-ca", SAMPLE_DATA, liveCtx);
    const caUrls = urls(ca);
    const indexable = SAMPLE_DATA.notices.filter((n) => n.state === "CA" && n.indexable && n.status !== "no-longer-listed");
    for (const n of indexable) expect(caUrls).toContain(`https://www.novapivots.com/layoffs/${n.company_slug}/${n.url_key}`);
    expect(caUrls.some((u) => u.includes("example-manufacturing"))).toBe(false); // older than 18 months
    expect(caUrls.some((u) => u.includes("example-small-studio"))).toBe(false); // 12 people, not a closure
    const notice = ca.find((e) => e.url.endsWith("/ca-2027-01-15"))!;
    expect((notice.lastModified as Date).toISOString().slice(0, 10)).toBe("2026-11-28");
    expect(urls(coreEntries(SAMPLE_DATA, liveCtx))).toContain("https://www.novapivots.com/warn/california");
    expect(sitemapFor("warn-zz", SAMPLE_DATA, liveCtx)).toEqual([]);
  });
});

describe("robots", () => {
  it("blocks private routes without catching public pages, and lists every sitemap", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    for (const rule of rules) {
      expect(rule.disallow).toEqual(expect.arrayContaining(["/app", "/brief", "/u$", "/u?", "/r/", "/cal/", "/api/", "/onboarding/", "/design"]));
      expect(rule.disallow).not.toContain("/r"); // would block /refunds and /register
    }
    expect(r.sitemap).toHaveLength(7);
    expect(r.sitemap).toContain("https://www.novapivots.com/sitemap/warn-ny.xml");
  });
});

describe("share copy", () => {
  it("uses the approved strings with public facts only", () => {
    expect(SHARE_HEADING).toBe("Send this to your team. It shows the dates that apply to everyone in this layoff, never your details.");
    expect(sharePrefill({ company: "Example Robotics", employees: 150, effectiveDate: "2027-02-01" }, "https://x.test/p")).toBe(
      "Example Robotics filed a WARN notice for 150 people effective February 1, 2027. This page lists the COBRA, unemployment, final-pay and visa deadlines with official sources: https://x.test/p",
    );
    expect(ogTagline("2027-02-01")).toBe("The deadlines that start on February 1, 2027, with sources");
    expect(whatsAppShareUrl("a b")).toBe("https://wa.me/?text=a%20b");
  });
});

describe("free checklist", () => {
  it("covers COBRA, unemployment, Marketplace and final pay with official links and no upsell", () => {
    for (const code of [...WARN_STATE_CODES, null]) {
      const items = buildChecklist(code);
      const keys = items.map((i) => i.key);
      expect(keys).toEqual(expect.arrayContaining(["unemployment", "cobra", "marketplace", "final-pay", "severance", "visa"]));
      const text = JSON.stringify(items).toLowerCase();
      expect(text).not.toMatch(/novapivots\.com|\/pricing|(?:severance|transition) pass|\$59|upgrade/);
      for (const item of items) for (const link of item.links) expect(link.url).toMatch(/^https:\/\//);
    }
  });

  it("states each state's final-pay rule from the rules table", () => {
    expect(buildChecklist("TX").find((i) => i.key === "final-pay")!.rule).toContain("within six calendar days");
    expect(buildChecklist("CA").find((i) => i.key === "final-pay")!.rule).toContain("at the time of termination");
    // Every hub state's rule is now checked against the statute or the state labor department.
    for (const code of ["CA", "NY", "TX", "WA", "NJ", "IL"] as const) {
      expect(buildChecklist(code).find((i) => i.key === "final-pay")!.notes.join(" ")).not.toMatch(/verifying this against the statute/);
    }
    expect(buildChecklist("IL").find((i) => i.key === "final-pay")!.rule).toContain("next regular payday");
  });
});

describe("pass mention", () => {
  it("uses the one price string", () => {
    expect(PASS_PRICE_LINE).toBe("$59 one-time (USD) · 90 days of access · no subscription, no auto-renew · 14-day full refund");
  });
});
