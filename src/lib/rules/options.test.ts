import { describe, expect, it } from "vitest";
import { parseDate, toISODate } from "@/lib/deadlines/dates";
import { analyzeGrant, analyzeGrants, isoTaxDate, planDeadline, type OptionGrant } from "./options";

const d = (s: string) => parseDate(s)!;
const iso = (date: Date) => toISODate(date);

describe("ISO tax-treatment date (earlier of 3 calendar months and 90 days)", () => {
  it.each([
    ["2027-01-31", "2027-04-30"], // worked example: 3 months clamps to Apr 30; 90 days is May 1
    ["2026-11-30", "2027-02-28"], // 3 months clamps to Feb 28; 90 days is also Feb 28
    ["2027-05-31", "2027-08-29"], // 90 days (Aug 29) is earlier than 3 months (Aug 31)
    ["2028-02-29", "2028-05-29"], // leap day: both land on May 29
    ["2026-03-15", "2026-06-13"], // mid-month: 90 days (Jun 13) beats 3 months (Jun 15)
  ])("separation %s -> %s", (sep, expected) => {
    expect(iso(isoTaxDate(d(sep)))).toBe(expected);
  });
});

describe("plan deadline uses the document's own unit", () => {
  it("adds days, months (clamped) and years, and estimates 90 days when unknown", () => {
    expect(iso(planDeadline(d("2027-01-31"), { amount: 90, unit: "days" }).date)).toBe("2027-05-01");
    expect(iso(planDeadline(d("2027-01-31"), { amount: 3, unit: "months" }).date)).toBe("2027-04-30");
    expect(iso(planDeadline(d("2028-02-29"), { amount: 10, unit: "years" }).date)).toBe("2038-02-28");
    const unknown = planDeadline(d("2027-01-31"), null);
    expect(iso(unknown.date)).toBe("2027-05-01");
    expect(unknown.estimated).toBe(true);
  });

  it("never shifts a weekend date", () => {
    // 2027-05-01 is a Saturday; it stays a Saturday.
    const date = planDeadline(d("2027-01-31"), { amount: 90, unit: "days" }).date;
    expect(date.getUTCDay()).toBe(6);
  });
});

describe("grant arithmetic", () => {
  const grant = (over: Partial<OptionGrant>): OptionGrant => ({ id: "g", kind: "iso", vestedShares: 1000, strike: 2.5, ...over });

  it("computes cost and spread, and flags underwater grants", () => {
    const r = analyzeGrant(grant({ value: 10 }), d("2027-01-31"));
    expect(r.cost).toBe(2500);
    expect(r.spread).toBe(7500);
    expect(r.underwater).toBe(false);
    const under = analyzeGrant(grant({ value: 1 }), d("2027-01-31"));
    expect(under.spread).toBe(0);
    expect(under.underwater).toBe(true);
    expect(analyzeGrant(grant({}), d("2027-01-31")).spread).toBeNull();
  });

  it("says when the plan date runs past the ISO date, and skips the ISO date for NSOs", () => {
    expect(analyzeGrant(grant({}), d("2027-01-31")).planVsIso).toBe("plan_later");
    expect(analyzeGrant(grant({ period: { amount: 3, unit: "months" } }), d("2027-01-31")).planVsIso).toBe("plan_controls");
    expect(analyzeGrant(grant({ kind: "nso" }), d("2027-01-31")).isoDate).toBeNull();
  });

  it("sums mixed ISO/NSO grants and finds the earliest plan date", () => {
    const r = analyzeGrants(
      [grant({ id: "a" }), grant({ id: "b", kind: "nso", vestedShares: 200, strike: 5, period: { amount: 30, unit: "days" } })],
      d("2027-01-31"),
    );
    expect(r.totalCost).toBe(3500);
    expect(iso(r.earliestPlanDate!)).toBe("2027-03-02");
    expect(iso(r.isoDate!)).toBe("2027-04-30");
  });
});
