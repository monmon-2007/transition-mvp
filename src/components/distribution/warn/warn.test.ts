import { describe, expect, it } from "vitest";
import { WARN_DATA, WARN_META, getNotice } from "./data";
import { companyIndexable, hubIndexable, indexPageIndexable, noticeIndexable, stateBlockReady, type GateContext } from "./gates";
import { byNewest, findNotice, lastChecked, monthRange, monthlyCounts, monthsWithNotices, noticeChanges } from "./queries";
import { hubPath, isMonthParam, monthPath, noticePath, planHref, shareUrl } from "./urls";
import { monthLabel, noticeDateText, weekdayDate } from "../format";
import { WARN_STATE_CODES, WARN_STATES, stateBySlug } from "../states";
import type { WarnNotice } from "./types";

const real: GateContext = { fixture: false, reviewerSet: true, stateReady: () => true };
const notice = (over: Partial<WarnNotice> = {}): WarnNotice => ({ ...WARN_DATA.notices[0], indexable: true, status: "current", ...over });

describe("fixture dataset", () => {
  it("is marked as fixture data and has the report's schema", () => {
    expect(WARN_META.fixture).toBe(true);
    expect(WARN_META.schema_version).toBe(1);
    for (const n of WARN_DATA.notices) {
      expect(WARN_STATE_CODES).toContain(n.state);
      expect(n.url_key).toMatch(/^(ca|ny|tx|wa|nj|il)-(notice-)?\d{4}-\d{2}-\d{2}/);
      expect(n.company_slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(["state-direct", "warn-feed"]).toContain(n.origin);
      expect(n.source_url).toMatch(/^https:\/\//);
    }
  });

  it("uses only made-up company names", () => {
    for (const c of WARN_DATA.companies) expect(c.company_canonical).toMatch(/^(Example|Sample|Demo|Fixture|Placeholder) /);
  });
});

describe("indexing gates", () => {
  it("never indexes fixture data or pages without a named reviewer", () => {
    expect(noticeIndexable(notice(), real)).toBe(true);
    expect(noticeIndexable(notice(), { ...real, fixture: true })).toBe(false);
    expect(noticeIndexable(notice(), { ...real, reviewerSet: false })).toBe(false);
    expect(hubIndexable("CA", { ...real, fixture: true })).toBe(false);
    expect(indexPageIndexable(false, { ...real, reviewerSet: false })).toBe(false);
  });

  it("respects the pipeline gates, listing status and the state block", () => {
    expect(noticeIndexable(notice({ indexable: false }), real)).toBe(false);
    expect(noticeIndexable(notice({ status: "no-longer-listed" }), real)).toBe(false);
    expect(noticeIndexable(notice(), { ...real, stateReady: () => false })).toBe(false);
    expect(hubIndexable("TX", { ...real, stateReady: (c) => c !== "TX" })).toBe(false);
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
    const n = WARN_DATA.notices.find((x) => x.status === "amended")!;
    expect(getNotice(n.company_slug, n.url_key)).toEqual({ notice: n, redirect: false });
    expect(getNotice(n.company_slug, "ca-1999-01-01")).toBeNull();
    const data = { ...WARN_DATA, notices: [{ ...n, url_aliases: ["ca-2027-01-01"] }] };
    expect(findNotice(data, n.company_slug, "ca-2027-01-01")?.redirect).toBe(true);
  });

  it("sorts newest first and counts notices per month", () => {
    const sorted = [...WARN_DATA.notices].sort(byNewest);
    expect(sorted[0].notice_date! >= sorted[sorted.length - 1].notice_date!).toBe(true);
    expect(monthRange(new Date(Date.UTC(2026, 0, 15)), 3)).toEqual(["2025-11", "2025-12", "2026-01"]);
    const counts = monthlyCounts(WARN_DATA.notices.filter((n) => n.state === "CA"), new Date(Date.UTC(2026, 10, 28)), 12);
    expect(counts).toHaveLength(12);
    expect(counts.at(-1)).toMatchObject({ month: "2026-11", notices: 2 });
    expect(monthsWithNotices(WARN_DATA.notices)[0]).toBe("2026-11");
  });

  it("uses the source's last successful check for current notices", () => {
    const n = WARN_DATA.notices.find((x) => x.status === "current" && x.origin === "state-direct")!;
    expect(lastChecked(WARN_DATA, n)).toBe(WARN_META.sources?.[`state-direct:${n.state}`]?.last_success);
    const gone = WARN_DATA.notices.find((x) => x.status === "no-longer-listed")!;
    expect(lastChecked(WARN_DATA, gone)).toBe(gone.last_seen);
  });

  it("collects a notice's change history", () => {
    const amended = WARN_DATA.notices.find((x) => x.status === "amended")!;
    expect(noticeChanges(WARN_DATA, amended).map((c) => c.kind)).toEqual(["amended", "added"]);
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
