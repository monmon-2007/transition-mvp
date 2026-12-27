import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SAMPLE_DATA } from "./__fixtures__/sample";
import { WARN_DATA, WARN_META, getNotice } from "./data";
import { companyIndexable, gateContext, hubIndexable, indexPageIndexable, noticeIndexable, stateBlockReady, type GateContext } from "./gates";
import { GROUP_FACT_PATHS, groupFactsFor } from "./layoffGroups";
import { displayName } from "./names";
import { severanceLinks } from "./SeveranceHelp";
import { byNewest, findNotice, lastChecked, monthRange, monthlyCounts, monthsWithNotices, noticeChanges } from "./queries";
import { addDays } from "@/lib/deadlines/dates";
import { hubPath, isMonthParam, monthPath, noticePath, planHref, shareUrl } from "./urls";
import { monthLabel, noticeDateText, weekdayDate } from "../format";
import { OPEN_WARN_STATES, reviewFor, type PageReview } from "../site";
import { WARN_STATE_CODES, WARN_STATES, stateBySlug } from "../states";
import type { WarnNotice } from "./types";

const real: GateContext = { fixture: false, anyOpen: true, stateReady: () => true };
const notice = (over: Partial<WarnNotice> = {}): WarnNotice => ({ ...SAMPLE_DATA.notices[0], indexable: true, status: "current", ...over });

const SAMPLE_NAME = /^(Example|Sample|Demo|Fixture|Placeholder) /;

describe.each([
  ["sample", SAMPLE_DATA],
  ["live", WARN_DATA],
])("%s dataset", (_name, data) => {
  it("has the report's schema", () => {
    expect(data.meta.schema_version).toBe(1);
    expect(data.notices.length).toBeGreaterThan(0);
    // Collect failures first: thousands of live notices make one expect() per field slow.
    const bad = data.notices.filter(
      (n) =>
        !WARN_STATE_CODES.includes(n.state) ||
        !/^(ca|ny|tx|wa|nj|il)-(notice-)?\d{4}-\d{2}-\d{2}/.test(n.url_key) ||
        !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n.company_slug) ||
        !["state-direct", "warn-feed"].includes(n.origin) ||
        !n.source_url.startsWith("https://"),
    );
    expect(bad.map((n) => n.notice_id)).toEqual([]);
  });

  it("gives every notice its own URL", () => {
    expect(new Set(data.notices.map((n) => `${n.company_slug}/${n.url_key}`)).size).toBe(data.notices.length);
  });
});

describe("sample and live data stay apart", () => {
  it("marks the sample as fixture data with only made-up company names", () => {
    expect(SAMPLE_DATA.meta.fixture).toBe(true);
    for (const c of SAMPLE_DATA.companies) expect(c.company_canonical).toMatch(SAMPLE_NAME);
  });

  it("publishes no sample companies as live data", () => {
    expect(WARN_META.fixture).toBe(false);
    const sampleSlugs = new Set(SAMPLE_DATA.companies.map((c) => c.company_slug));
    expect(WARN_DATA.companies.filter((c) => sampleSlugs.has(c.company_slug))).toEqual([]);
  });

  it("looks up a live notice by its URL", () => {
    const n = WARN_DATA.notices[0];
    expect(getNotice(n.company_slug, n.url_key)).toEqual({ notice: n, redirect: false });
  });
});

describe("severance links", () => {
  const signHref = (states: Parameters<typeof severanceLinks>[0]) => severanceLinks(states)[0].href;

  it("sends New York pages to New York's law and the rest to the calculator", () => {
    expect(signHref(["NY"])).toBe("/guides/new-york-severance-agreement");
    expect(signHref(["WA"])).toBe("/tools/severance-review-period-calculator");
    expect(signHref(["CA", "NY"])).toBe("/tools/severance-review-period-calculator");
  });

  it("always includes the offer guide and the example agreement", () => {
    for (const code of WARN_STATE_CODES) {
      expect(severanceLinks([code]).slice(1).map((l) => l.href)).toEqual(["/guides/is-my-severance-offer-fair", "/example-severance-agreement"]);
    }
  });
});

describe("group facts", () => {
  const day = (iso: string, days = 0) => addDays(new Date(`${iso}T00:00:00Z`), days).toISOString().slice(0, 10);

  it("belong to a notice we publish, in date order, each with a source", () => {
    for (const path of GROUP_FACT_PATHS) {
      const [slug, key] = path.split("/");
      expect(getNotice(slug, key)?.redirect, path).toBe(false);
      const facts = groupFactsFor({ company_slug: slug, url_key: key })!;
      const dates = facts.dates.map((d) => d.date);
      expect(dates).toEqual([...dates].sort());
      expect(dates[0]).toBe(facts.lastDay);
      for (const s of [...facts.dates, ...facts.pay]) expect(s.source.url).toMatch(/^https:/);
    }
    expect(groupFactsFor({ company_slug: "boeing", url_key: "ca-2025-01-17" })).toBeNull();
  });

  it("counts SPEEA's dates from the last payroll day", () => {
    const { lastDay, dates } = groupFactsFor({ company_slug: "boeing", url_key: "wa-2027-01-22" })!;
    const monthEnd = "2027-02-28";
    // Last day, month end, 31 days, 60 days, 60 days after coverage ends, three months after month end.
    expect(dates.map((d) => d.date)).toEqual([lastDay, monthEnd, day(lastDay, 31), day(lastDay, 60), day(monthEnd, 60), "2027-05-31"]);
  });
});

describe("company names", () => {
  it("adds the name people know when the filed one doesn't contain it", () => {
    expect(displayName("Federal Express")).toBe("Federal Express (FedEx)");
    expect(displayName("Federal Express Corporation - Santa Fe")).toBe("Federal Express Corporation - Santa Fe (FedEx)");
    expect(displayName("FedEx Corporation - Plano")).toBe("FedEx Corporation - Plano");
    expect(displayName("Federal Expressions")).toBe("Federal Expressions");
    expect(displayName("Boeing")).toBe("Boeing");
  });
});

describe("indexing gates", () => {
  it("never indexes fixture data, or anything while no state is open", () => {
    expect(noticeIndexable(notice(), real)).toBe(true);
    expect(noticeIndexable(notice(), { ...real, fixture: true })).toBe(false);
    expect(noticeIndexable(notice(), { ...real, anyOpen: false })).toBe(false);
    expect(hubIndexable("CA", { ...real, fixture: true })).toBe(false);
    expect(indexPageIndexable(false, { ...real, anyOpen: false })).toBe(false);
  });

  it("respects the pipeline gates, listing status and the state block", () => {
    expect(noticeIndexable(notice({ indexable: false }), real)).toBe(false);
    expect(noticeIndexable(notice({ status: "no-longer-listed" }), real)).toBe(false);
    expect(noticeIndexable(notice(), { ...real, stateReady: () => false })).toBe(false);
    expect(hubIndexable("TX", { ...real, stateReady: (c) => c !== "TX" })).toBe(false);
  });

  it("opens only the listed states", () => {
    const ctx = gateContext({ fixture: false }, OPEN_WARN_STATES);
    expect(WARN_STATE_CODES.filter((c) => hubIndexable(c, ctx))).toEqual(["CA", "WA"]);
    expect(indexPageIndexable(false, ctx)).toBe(true);
    expect(noticeIndexable(notice({ state: "CA" }), ctx)).toBe(true);
    expect(noticeIndexable(notice({ state: "TX" }), ctx)).toBe(false);
    const closed = gateContext({ fixture: false }, []);
    expect(WARN_STATE_CODES.filter((c) => hubIndexable(c, closed))).toEqual([]);
    expect(indexPageIndexable(false, closed)).toBe(false);
  });

  it("spends the page budget on the same states the site opens", () => {
    const config = readFileSync("scripts/warn/warnlib/config.py", "utf8");
    const states = /^OPEN_STATES = \(([^)]*)\)/m.exec(config)?.[1].match(/[A-Z]{2}/g);
    expect(states).toEqual([...OPEN_WARN_STATES]);
  });

  it("names a reviewer only on pages the review fully covers", () => {
    const review: PageReview = { name: "Test Reviewer", date: "2026-12-24", states: ["CA", "WA"] };
    expect(reviewFor(["CA"], review)).toBe(review);
    expect(reviewFor(["CA", "TX"], review)).toBeNull();
    expect(reviewFor(WARN_STATE_CODES, review)).toBeNull();
    expect(reviewFor(undefined, review)).toBeNull();
    expect(reviewFor([], review)).toBeNull();
    expect(reviewFor(["CA"], null)).toBeNull();
  });

  it("indexes a company page only with at least one indexed notice", () => {
    expect(companyIndexable([notice({ indexable: false }), notice()], real)).toBe(true);
    expect(companyIndexable([notice({ indexable: false })], real)).toBe(false);
  });

  it("noindexes filtered /layoffs views", () => {
    expect(indexPageIndexable(true, real)).toBe(false);
    expect(indexPageIndexable(false, real)).toBe(true);
  });

  it("finds final-pay and unemployment rules for all six states", () => {
    for (const code of WARN_STATE_CODES) expect(stateBlockReady(code), code).toBe(true);
  });
});

describe("queries", () => {
  it("looks up notices by company and URL key, following aliases", () => {
    const n = SAMPLE_DATA.notices.find((x) => x.status === "amended")!;
    expect(findNotice(SAMPLE_DATA, n.company_slug, n.url_key)).toEqual({ notice: n, redirect: false });
    expect(findNotice(SAMPLE_DATA, n.company_slug, "ca-1999-01-01")).toBeNull();
    const data = { ...SAMPLE_DATA, notices: [{ ...n, url_aliases: ["ca-2027-01-01"] }] };
    expect(findNotice(data, n.company_slug, "ca-2027-01-01")?.redirect).toBe(true);
  });

  it("sorts newest first and counts notices per month", () => {
    const sorted = [...SAMPLE_DATA.notices].sort(byNewest);
    expect(sorted[0].notice_date! >= sorted[sorted.length - 1].notice_date!).toBe(true);
    expect(monthRange(new Date(Date.UTC(2026, 0, 15)), 3)).toEqual(["2025-11", "2025-12", "2026-01"]);
    const counts = monthlyCounts(SAMPLE_DATA.notices.filter((n) => n.state === "CA"), new Date(Date.UTC(2026, 10, 28)), 12);
    expect(counts).toHaveLength(12);
    expect(counts.at(-1)).toMatchObject({ month: "2026-11", notices: 2 });
    expect(monthsWithNotices(SAMPLE_DATA.notices)[0]).toBe("2026-11");
  });

  it("uses the source's last successful check for current notices", () => {
    const n = SAMPLE_DATA.notices.find((x) => x.status === "current" && x.origin === "state-direct")!;
    expect(lastChecked(SAMPLE_DATA, n)).toBe(SAMPLE_DATA.meta.sources?.[`state-direct:${n.state}`]?.last_success);
    const gone = SAMPLE_DATA.notices.find((x) => x.status === "no-longer-listed")!;
    expect(lastChecked(SAMPLE_DATA, gone)).toBe(gone.last_seen);
  });

  it("collects a notice's change history", () => {
    const amended = SAMPLE_DATA.notices.find((x) => x.status === "amended")!;
    expect(noticeChanges(SAMPLE_DATA, amended).map((c) => c.kind)).toEqual(["amended", "added"]);
  });
});

describe("URLs", () => {
  it("follows the report's URL scheme", () => {
    expect(noticePath({ company_slug: "example-robotics", url_key: "ca-2027-01-15" })).toBe("/layoffs/example-robotics/ca-2027-01-15");
    expect(hubPath("NY")).toBe("/warn/new-york");
    expect(monthPath("NJ", "2026-11")).toBe("/warn/new-jersey/2026-11");
    expect(isMonthParam("2026-11")).toBe(true);
    expect(isMonthParam("2026-13")).toBe(false);
    expect(stateBySlug("new-jersey")?.code).toBe("NJ");
    expect(Object.values(WARN_STATES).map((s) => s.slug)).toEqual(["california", "new-york", "texas", "washington", "new-jersey", "illinois"]);
  });

  it("builds the plan link from public notice data only", () => {
    expect(planHref({ state: "CA", effective_date: "2027-01-15", company_slug: "example-robotics" })).toBe(
      "/plan?state=ca&date=2027-01-15&company=example-robotics",
    );
  });

  it("tracks shares with UTM parameters only", () => {
    const url = shareUrl("https://www.novapivots.com/layoffs/example-robotics/ca-2027-01-15?ref=x#d=2027-01-01", "slack");
    expect(url).toBe("https://www.novapivots.com/layoffs/example-robotics/ca-2027-01-15?utm_source=share&utm_medium=slack&utm_campaign=notice");
  });
});

describe("formatting", () => {
  it("shows weekdays and month-only notice dates", () => {
    expect(weekdayDate("2027-01-15")).toBe("Friday, January 15, 2027");
    expect(monthLabel("2026-11")).toBe("November 2026");
    expect(noticeDateText("2026-11-01", "month")).toBe("November 2026 (month posted)");
    expect(noticeDateText("2026-11-02", "day")).toBe("November 2, 2026");
    expect(noticeDateText(null, null)).toBe("Not listed");
  });
});
