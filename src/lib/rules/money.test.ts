import { describe, expect, it } from "vitest";
import { parseDate } from "@/lib/deadlines/dates";
import { computePto, hourlyFromSalary, ptoEstimate } from "./pto";
import { buildLedger } from "./ledger";
import { mapVests, parseVestSchedule } from "./rsu";
import { severancePhrase, severanceWeeksAffected, uiRow, uiSummary, waitingWeekLine, maxTotalText } from "./unemployment";
import { warnScreen } from "./warn";
import { estimateWithholding } from "./withholding";

const d = (s: string) => parseDate(s)!;

describe("supplemental withholding (Pub 15, 2026)", () => {
  it("withholds 22% federal plus Social Security up to the wage base and Medicare with the 0.9% surtax", () => {
    const r = estimateWithholding({ amount: 100_000, ytdWages: 150_000, ytdSupplemental: 0, paymentYear: 2026 });
    expect(r.federal).toBe(22_000);
    expect(r.socialSecurity).toBe(2_139); // 6.2% of the $34,500 left under $184,500
    expect(r.medicare).toBe(1_900); // 1.45% of 100k + 0.9% of the 50k above $200k
    expect(r.net).toBe(73_961);
    expect(r.pendingNote).toBeNull();
  });

  it("applies 37% above $1 million of supplemental wages", () => {
    expect(estimateWithholding({ amount: 1_200_000, paymentYear: 2026 }).federal).toBe(294_000);
    expect(estimateWithholding({ amount: 100_000, ytdSupplemental: 950_000, paymentYear: 2026 }).federal).toBe(11_000 + 18_500);
  });

  it("flags a 2027 payment as using 2026 figures until January's update", () => {
    expect(estimateWithholding({ amount: 10_000, paymentYear: 2027 }).pendingNote).toBe("Uses 2026 IRS figures; 2027 figures pending.");
  });
});

describe("PTO payout", () => {
  it("estimates hours × final rate (two weeks at $200k is about $7,700)", () => {
    expect(ptoEstimate(80, hourlyFromSalary(200_000))).toBe(7_692);
  });

  it("uses the approved line for each status", () => {
    expect(computePto("CA", { hours: 80, hourlyRate: 100 })!.lines[0]).toBe(
      "California treats earned vacation as wages that must be paid at separation (Cal. Lab. Code § 227.3). If your accrued vacation is 80 hours, a payout at your final rate would be about $8,000 (estimate).",
    );
    expect(computePto("TX")!.lines[0]).toBe("Whether unused PTO is paid out depends on your employer's written policy.");
    expect(computePto("FL")!.lines[0]).toBe("Florida has no state payout requirement; your employer's policy controls.");
    expect(computePto("IL")!.status).toBe("mandatory");
    expect(computePto("NY")!.lines[0]).toContain("unless your employer has a written policy");
  });

  it("shows a state's condition inline and its qualification on its own line", () => {
    expect(computePto("ME")!.lines[0]).toBe(
      "Maine treats earned vacation as wages that must be paid at separation if your employer has 11 or more employees and isn't a public employer, for vacation accrued since January 1, 2023 (26 M.R.S. § 626).",
    );
    expect(computePto("ME")!.lines[1]).toBe("A union contract that addresses vacation payout replaces this rule.");
    expect(computePto("MD")!.lines).toEqual([
      "Payout is generally owed unless your employer has a written policy saying it's forfeited. Check your handbook.",
      "In Maryland, a forfeiture policy counts only if you were told in writing when you were hired.",
    ]);
    // North Dakota's payout no longer depends on the job loss being involuntary.
    expect(computePto("ND")!.lines.join(" ")).not.toContain("involuntary");
    expect(computePto("ND")!.provenance.tier).toBe("primary");
  });
});

describe("unemployment flags (DOL)", () => {
  it("computes the 'up to' amount as maximum weekly benefit × maximum weeks", () => {
    expect(maxTotalText(uiRow("MA")!)).toBe("$33,150");
    expect(maxTotalText(uiRow("FL")!)).toBe("$3,300");
    expect(maxTotalText(uiRow("IL")!)).toBe("$16,328 ($22,334 with dependents' allowances)");
  });

  it("fills the severance brace from DOL's A/P codes", () => {
    expect(severancePhrase(uiRow("CA")!)).toBe("is not listed as reducing benefits");
    expect(severancePhrase(uiRow("GA")!)).toBe("may deny benefits for the weeks it covers");
    expect(severancePhrase(uiRow("NY")!)).toContain("may reduce your weekly benefit");
    expect(uiSummary("NJ")!.severanceSentence).toBe("In New Jersey, DOL's summary says severance (dismissal pay) is not listed as reducing benefits.");
  });

  it("applies Florida's weeks-disqualified formula", () => {
    expect(severanceWeeksAffected(uiRow("FL")!, { severance: 10_000, weeklyWage: 1_500 })).toEqual({ weeks: 6, kind: "florida_weeks" });
    expect(severanceWeeksAffected(uiRow("CA")!, { severance: 10_000, weeklyWage: 1_500 })).toBeNull();
  });

  it("describes waiting weeks: none in GA and NJ, paid later in TX", () => {
    expect(waitingWeekLine(uiRow("GA")!)).toBe("DOL's summary lists no waiting week.");
    expect(waitingWeekLine(uiRow("NJ")!)).toBe("DOL's summary lists no waiting week.");
    expect(waitingWeekLine(uiRow("TX")!)).toContain("becomes payable later");
    expect(waitingWeekLine(uiRow("IN")!)).toContain("WARN Act");
  });
});

describe("WARN screener", () => {
  it("computes the federal shortfall and an upper bound, never more than 60 days", () => {
    const r = warnScreen({ state: "TX", noticeDate: d("2026-10-01"), separation: d("2026-11-01"), dailyPay: 500 });
    expect(r.lawName).toBe("federal");
    expect(r.noticeDays).toBe(31);
    expect(r.shortfall).toBe(29);
    expect(r.backPayUpperBound).toBe(14_500);
    const ny = warnScreen({ state: "NY", noticeDate: d("2026-10-02"), separation: d("2026-11-01"), dailyPay: 400 });
    expect(ny.requiredDays).toBe(90);
    expect(ny.backPayUpperBound).toBe(24_000); // min(60, 60) days
  });

  it("computes New Jersey's statutory severance (8 years at $3,000/week, short notice)", () => {
    const r = warnScreen({ state: "NJ", noticeDate: d("2026-10-02"), separation: d("2026-11-01"), njFullYears: 8, njWeeklyFinal: 3_000, njWeeklyAverage: 2_800 });
    expect(r.nj).toMatchObject({ weeks: 12, amount: 36_000, shortNotice: true });
  });

  it("gives no upper bound when pay ran through the notice period", () => {
    const r = warnScreen({ state: "CA", noticeDate: d("2026-10-01"), separation: d("2026-11-01"), dailyPay: 500, paidThroughNotice: true });
    expect(r.backPayUpperBound).toBeNull();
    expect(r.list?.url).toBe("https://edd.ca.gov/en/jobs_and_training/Layoff_Services_WARN/");
  });
});

describe("RSU vests around separation", () => {
  it("finds the last and next vests and the shares scheduled after", () => {
    const vests = [
      { date: "2026-11-15", shares: 100 },
      { date: "2027-02-15", shares: 100 },
      { date: "2027-05-15", shares: 100 },
    ];
    const r = mapVests(vests, d("2026-11-30"), 50);
    expect(r.last?.shares).toBe(100);
    expect(r.next?.daysAfter).toBe(77);
    expect(r.totalAfter).toBe(200);
    expect(r.valueAfter).toBe(10_000);
    expect(mapVests(vests, d("2026-11-30")).valueAfter).toBeNull();
  });

  it("parses pasted portal lines", () => {
    expect(parseVestSchedule("2027-03-15, 250\n3/15/2027 1,250 shares\nno date here")).toEqual([
      { date: "2027-03-15", shares: 250 },
      { date: "2027-03-15", shares: 1250 },
    ]);
  });
});

describe("money ledger", () => {
  it("keeps three columns and never adds a total", () => {
    const ledger = buildLedger({
      netSeverance: { gross: 100_000, net: 73_961, pendingNote: null },
      unemployment: { weekly: 450, weeks: 26, stateName: "California" },
      loanOffset: { amount: 12_000, dueDate: d("2027-04-15") },
      warnUpperBound: { amount: 14_500, lawName: "federal" },
    });
    expect(ledger.comingToYou.map((l) => l.id)).toEqual(["net-severance"]);
    expect(ledger.benefitsToClaim[0].amount).toBe(11_700);
    expect(ledger.atRisk.map((l) => l.id)).toEqual(["loan-offset", "warn-shortfall"]);
    expect(ledger.atRisk[1].flag).toBe("only if the law applies");
    expect(Object.keys(ledger)).toEqual(["comingToYou", "benefitsToClaim", "atRisk"]);
  });
});
