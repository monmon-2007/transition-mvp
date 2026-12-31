import { describe, expect, it } from "vitest";
import { parseDate, toISODate } from "@/lib/deadlines/dates";
import {
  computeFinalPay,
  evaluateFinalPayRule,
  finalPayCases,
  finalPayCopy,
  finalPayInputsFor,
  finalPayReasonMatters,
  finalPayStates,
  finalPaySummary,
  verifiedFinalPayStates,
} from "./finalPay";

const d = (s: string) => parseDate(s)!;
// Friday, November 27, 2026
const FRIDAY = d("2026-11-27");

function due(state: string, facts: Partial<Parameters<typeof computeFinalPay>[1]> = {}) {
  const r = computeFinalPay(state, { lastDay: FRIDAY, ...facts })!;
  return r.date ? toISODate(r.date) : null;
}

describe("final-pay rule types", () => {
  it("immediate, calendar days, working days, next business day and hours", () => {
    expect(due("CA")).toBe("2026-11-27");
    expect(due("TX")).toBe("2026-12-03"); // 6 calendar days, no weekend shifting
    expect(due("AK")).toBe("2026-12-02"); // 3 working days: Mon, Tue, Wed
    expect(due("CT")).toBe("2026-11-30"); // next business day after a Friday is Monday
    expect(due("NH")).toBe("2026-11-30"); // 72 hours
  });

  it("asks for the payday when the rule needs it", () => {
    const r = computeFinalPay("NY", { lastDay: FRIDAY })!;
    expect(r.date).toBeNull();
    expect(r.needs).toEqual(["nextPayday"]);
    expect(due("NY", { nextPayday: d("2026-12-04") })).toBe("2026-12-04");
    // A payday before the last day isn't a "next" payday.
    expect(due("NY", { nextPayday: d("2026-11-20") })).toBeNull();
  });

  it("earlier-of rules give a valid bound from any known part", () => {
    expect(due("ID")).toBe("2026-12-11"); // 10 working days when the payday is unknown
    expect(due("ID", { nextPayday: d("2026-12-04") })).toBe("2026-12-04");
    // Arizona's other bound is the end of the next pay period, not the payday, so the payday doesn't move it.
    expect(due("AZ")).toBe("2026-12-08");
    expect(due("AZ", { nextPayday: d("2026-12-04") })).toBe("2026-12-08");
  });

  it("second-round corrections: Oklahoma and Ohio follow the regular payday; Montana layoffs are immediate", () => {
    expect(due("OK")).toBeNull();
    expect(due("OK", { nextPayday: d("2026-12-04") })).toBe("2026-12-04"); // no 14-day minimum
    expect(computeFinalPay("OH", { lastDay: FRIDAY })!.needs).toEqual(["nextPayday"]);
    expect(due("MT")).toBe("2026-11-27");
    expect(due("CO")).toBe("2026-11-27");
    expect(due("UT")).toBe("2026-11-28"); // 24 hours
    expect(due("TN", { nextPayday: d("2026-12-04") })).toBe("2026-12-18"); // 21 days is later
  });

  it("statute corrections: immediate in Nevada and Michigan, business days in Delaware", () => {
    expect(due("NV")).toBe("2026-11-27");
    expect(due("MI")).toBe("2026-11-27");
    expect(due("DE")).toBeNull();
    expect(due("DE", { nextPayday: d("2026-11-30") })).toBe("2026-12-02"); // 3 business days beats an earlier payday
    expect(due("DC")).toBe("2026-11-30");
  });

  it("later-of rules wait for every part", () => {
    expect(due("KY")).toBeNull();
    expect(due("KY", { nextPayday: d("2026-12-04") })).toBe("2026-12-11");
  });

  it("demand-based and pay-period rules", () => {
    expect(due("MN")).toBeNull();
    expect(due("MN", { demandDate: d("2026-12-01") })).toBe("2026-12-01"); // due on written demand
    const endOfPeriod = { type: "end_of_pay_period" } as const;
    expect(evaluateFinalPayRule(endOfPeriod, { lastDay: FRIDAY }).needs).toEqual(["payPeriodEnd"]);
    expect(toISODate(evaluateFinalPayRule(endOfPeriod, { lastDay: FRIDAY, payPeriodEnd: d("2026-11-30") }).date!)).toBe("2026-11-30");
    // Washington's labor department applies its statute as the next regular payday.
    expect(finalPayInputsFor("WA")).toEqual(["nextPayday"]);
    expect(due("WA", { nextPayday: d("2026-12-04") })).toBe("2026-12-04");
    expect(finalPayInputsFor("ME")).toEqual(["nextPayday"]);
    expect(finalPayInputsFor("MN")).toEqual(["demandDate"]);
  });
});

describe("final-pay provenance and copy", () => {
  it("marks statute-verified rows primary and vendor rows secondary", () => {
    for (const s of ["CA", "MA", "TX", "NY", "NC", "WA", "NJ", "FL", "VA", "AZ", "MN", "OR", "MD", "DC", "NV", "MO", "WI", "MI", "SC", "VT", "ME", "ID", "NH", "DE", "RI", "WV", "KS",
      "UT", "PA", "OH", "IL", "CT", "TN", "LA", "NE", "OK", "KY", "IA", "IN", "SD", "MT", "ND", "WY", "CO", "HI", "AK", "AR", "NM"]) {
      expect(computeFinalPay(s, { lastDay: FRIDAY })!.provenance.tier).toBe("primary");
    }
    for (const s of ["GA", "AL", "MS"]) {
      const p = computeFinalPay(s, { lastDay: FRIDAY })!.provenance;
      expect(p.tier).toBe("secondary");
      expect(p.vendor).toBeTruthy();
    }
  });

  it("fills the approved sentence, with vacation and the California penalty where they apply", () => {
    const copy = finalPayCopy(computeFinalPay("CA", { lastDay: FRIDAY })!);
    expect(copy.lead).toBe("In California, wages for an involuntary separation are generally due at the time of termination; for you, on or before November 27, 2026.");
    expect(copy.vacation).toBe("This includes accrued vacation.");
    expect(copy.penalty).toContain("Labor Code 203");
    expect(finalPayCopy(computeFinalPay("TX", { lastDay: FRIDAY })!).vacation).toBeNull();
  });

  it("links an official wage-claim page", () => {
    expect(computeFinalPay("CA", { lastDay: FRIDAY })!.wageClaim.url).toBe("https://www.dir.ca.gov/dlse/howtofilewageclaim.htm");
    expect(computeFinalPay("OH", { lastDay: FRIDAY })!.wageClaim.url).toBe("https://www.dol.gov/agencies/whd/state/contacts");
  });
});

describe("laid off, fired and quit", () => {
  it("Connecticut dates a layoff and a firing differently, and shows the earlier date when it isn't told", () => {
    const payday = { nextPayday: d("2026-12-04") };
    expect(due("CT", { ...payday, reason: "discharge" })).toBe("2026-11-30");
    expect(due("CT", { ...payday, reason: "layoff" })).toBe("2026-12-04");
    expect(due("CT", payday)).toBe("2026-11-30");
    expect(due("CT", { reason: "layoff" })).toBeNull();
    expect(finalPayInputsFor("CT", "layoff")).toEqual(["nextPayday"]);
    expect(finalPayInputsFor("CT", "discharge")).toEqual([]);
    expect(computeFinalPay("CT", { lastDay: FRIDAY, reason: "layoff" })!.provenance.citation).toBe("Conn. Gen. Stat. § 31-71c(c)");
    expect(finalPayStates().filter(finalPayReasonMatters)).toEqual(["CT"]);
  });

  it("gives the reason no effect where the law makes no distinction", () => {
    expect(due("TX", { reason: "layoff" })).toBe(due("TX"));
  });

  it("answers in plain sentences", () => {
    expect(finalPaySummary("CT")).toEqual({
      involuntary:
        "If you're fired in Connecticut, your final paycheck is generally due by the next business day. If you're laid off, it's due by the next regular payday.",
      quit: "If you quit, the deadline is the same as for a layoff.",
    });
    expect(finalPaySummary("TX")!.quit).toBe("If you quit, it's generally due by the next regular payday after you resign.");
    expect(finalPaySummary("WA")!.quit).toBe("The same deadline applies if you quit.");
    expect(finalPaySummary("VA")!.quit).toBe("We found no separate deadline for quitting.");
    expect(finalPaySummary("NJ")!.quit).toBeNull();
  });

  it("cites a law for every quitting deadline that differs", () => {
    for (const s of verifiedFinalPayStates()) {
      const quit = finalPayCases(s)!.quit;
      if (quit && quit.same === null) expect(quit.citation, s).toMatch(/§|Code|MCL|MCA|ORS|RSA|R\.S\.|AS /);
    }
  });
});
