import { describe, expect, it } from "vitest";
import { isUntouchedPlan } from "./planInputs";

describe("isUntouchedPlan", () => {
  it("is true for a new plan and for one whose answers were all cleared", () => {
    expect(isUntouchedPlan({})).toBe(true);
    expect(isUntouchedPlan({ terminationDate: null, workState: "" })).toBe(true);
  });

  it("is false once anything is answered", () => {
    expect(isUntouchedPlan({ terminationDate: "2026-12-18" })).toBe(false);
    expect(isUntouchedPlan({ workState: "TX" })).toBe(false);
  });

  it("doesn't count what a WARN notice link filled in, but counts answers added to it", () => {
    const fromNotice = { terminationDate: "2027-01-15", workState: "CA", prefilledFrom: { company: "acme", date: "2027-01-15" } };
    expect(isUntouchedPlan(fromNotice)).toBe(true);
    expect(isUntouchedPlan({ ...fromNotice, severanceReceivedDate: "2027-01-10" })).toBe(false);
  });
});
