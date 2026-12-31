import { describe, expect, it } from "vitest";
import { finalPaySummary, verifiedFinalPayStates } from "@/lib/rules/finalPay";
import { finalPayDescription, finalPayExample, finalPayTitle } from "./finalPayPages";

describe("public final-paycheck pages", () => {
  it("titles each page the way people search for it", () => {
    expect(finalPayTitle("CT")).toBe("Connecticut final paycheck law: when it's due");
  });

  it("puts the answer in the description, uncut", () => {
    for (const s of verifiedFinalPayStates()) {
      const text = finalPayDescription(s);
      expect(text.startsWith(finalPaySummary(s)!.involuntary), s).toBe(true);
      expect(text.length, `${s}: ${text}`).toBeLessThanOrEqual(230);
    }
    expect(finalPayDescription("TX")).toBe(
      "If you're laid off or fired in Texas, your final paycheck is generally due within six calendar days of discharge. Work out your date, free.",
    );
  });

  it("works an example for every state", () => {
    for (const s of verifiedFinalPayStates()) for (const r of finalPayExample(s).results) expect(r.iso, s).toMatch(/^2027-0[12]-\d\d$/);
    expect(finalPayExample("CT").results).toEqual([
      { label: "If you were fired", iso: "2027-01-15" },
      { label: "If you were laid off", iso: "2027-01-22" },
    ]);
    expect(finalPayExample("CA").results[0].iso).toBe("2027-01-14");
    expect(finalPayExample("WA").results[0].iso).toBe("2027-01-22");
    expect(finalPayExample("MN").given).toContain("in writing");
  });
});
