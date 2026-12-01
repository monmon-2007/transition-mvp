import { describe, expect, it } from "vitest";
import { computeDeadlines, OWBPA_CHECKLIST, RULES_LAST_CHECKED, type DeadlineItem } from "./index";

const TODAY = new Date(2026, 10, 28); // November 28, 2026 (local)
const byId = (items: DeadlineItem[], id: string) => items.find((i) => i.id === id);

describe("spouse-plan special enrollment", () => {
  it("is 30 days after coverage ends, 60 when losing Medicaid or CHIP", () => {
    const base = { terminationDate: "2027-01-31", healthCoverageEnds: "2027-01-31", spouseHasPlan: "yes" as const };
    expect(byId(computeDeadlines(base, TODAY), "health.spouse-plan-special-enrollment")!.dueDate).toBe("2027-03-02");
    expect(byId(computeDeadlines({ ...base, losingMedicaidChip: true }, TODAY), "health.spouse-plan-special-enrollment")!.dueDate).toBe("2027-04-01");
  });

  it("only appears when the user says a spouse plan may exist", () => {
    expect(byId(computeDeadlines({ terminationDate: "2027-01-31" }, TODAY), "health.spouse-plan-special-enrollment")).toBeUndefined();
    expect(byId(computeDeadlines({ terminationDate: "2027-01-31", spouseHasPlan: "no" }, TODAY), "health.spouse-plan-special-enrollment")).toBeUndefined();
    const unsure = byId(computeDeadlines({ terminationDate: "2027-01-31", spouseHasPlan: "unsure" }, TODAY), "health.spouse-plan-special-enrollment")!;
    expect(unsure.basis).toBe("estimated"); // coverage end assumed at month end
    expect(unsure.appliesIf).toBeTruthy();
  });

  it("says COBRA 'runs out', never 'ends'", () => {
    const item = byId(computeDeadlines({ terminationDate: "2027-01-31", spouseHasPlan: "yes" }, TODAY), "health.spouse-plan-special-enrollment")!;
    expect(item.howCalculated).toContain("once your COBRA coverage runs out");
  });
});

describe("OWBPA group-layoff checklist", () => {
  it("attaches the five-item checklist for 40+ in a group layoff, and only then", () => {
    const group = byId(computeDeadlines({ terminationDate: "2026-11-30", age40Plus: true, groupLayoff: true }, TODAY), "severance-review-period")!;
    expect(group.checklist).toEqual(OWBPA_CHECKLIST);
    expect(group.checklist!.items).toHaveLength(5);
    expect(group.dueDate).toBe("2027-01-14"); // 45 days
    const individual = byId(computeDeadlines({ terminationDate: "2026-11-30", age40Plus: true, groupLayoff: false }, TODAY), "severance-review-period")!;
    expect(individual.checklist).toBeUndefined();
    expect(individual.dueDate).toBe("2026-12-21"); // 21 days
    const signBy = byId(computeDeadlines({ terminationDate: "2026-11-30", severanceSignDeadline: "2027-01-20", age40Plus: true, groupLayoff: true }, TODAY), "severance-sign")!;
    expect(signBy.checklist).toBeDefined();
  });
});

describe("review periods across month ends and leap days (never weekend-shifted)", () => {
  it.each([
    ["2027-01-31", true, "2027-03-17"],
    ["2026-11-30", false, "2026-12-21"],
    ["2027-05-31", true, "2027-07-15"],
    ["2028-02-29", false, "2028-03-21"],
  ])("separation %s (group %s) -> %s", (sep, group, expected) => {
    const item = byId(computeDeadlines({ terminationDate: sep, age40Plus: true, groupLayoff: group as boolean, severanceReceivedDate: sep }, TODAY), "severance-review-period")!;
    expect(item.dueDate).toBe(expected);
  });

  it("measures from the receipt date, not the notice date, when both differ", () => {
    const item = byId(computeDeadlines({ terminationDate: "2026-11-30", severanceReceivedDate: "2026-12-04", age40Plus: true, groupLayoff: false }, TODAY), "severance-review-period")!;
    expect(item.dueDate).toBe("2026-12-25"); // a holiday, left as is
  });
});

describe("final paycheck, loan offset, visa stay and FSA run-out", () => {
  it("adds the state's final-pay rule with its source tier and a wage-claim link", () => {
    const item = byId(computeDeadlines({ terminationDate: "2026-11-27", workState: "CA" }, TODAY), "pay.final-paycheck")!;
    expect(item.dueDate).toBe("2026-11-27");
    expect(item.source.tier).toBe("primary");
    expect(item.links?.[0].url).toBe("https://www.dir.ca.gov/dlse/howtofilewageclaim.htm");
    const ny = byId(computeDeadlines({ terminationDate: "2026-11-27", workState: "NY" }, TODAY), "pay.final-paycheck")!;
    expect(ny.dueDate).toBeNull();
    expect(ny.basis).toBe("undated");
  });

  it("adds the loan-offset rollover deadline only for users with a plan loan", () => {
    const item = byId(computeDeadlines({ terminationDate: "2026-06-15", has401kLoan: true, loanBalance: 12000 }, TODAY), "retirement.loan-offset-rollover")!;
    expect(item.dueDate).toBe("2027-04-15");
    expect(item.howCalculated).toContain("$12,000");
    expect(item.howCalculated).toContain("October 15, 2027");
    expect(byId(computeDeadlines({ terminationDate: "2026-06-15" }, TODAY), "retirement.loan-offset-rollover")).toBeUndefined();
  });

  it("ends the visa grace period at the earlier of 60 days and the authorized stay", () => {
    const item = byId(computeDeadlines({ terminationDate: "2027-01-31", visaType: "H-1B", authorizedStayEnd: "2027-02-15" }, TODAY), "immigration-grace-period")!;
    expect(item.dueDate).toBe("2027-02-15");
    expect(byId(computeDeadlines({ terminationDate: "2027-01-31", visaType: "H-1B" }, TODAY), "immigration-grace-period")!.dueDate).toBe("2027-04-01");
  });

  it("uses the plan's run-out period for FSA claims when given", () => {
    const item = byId(computeDeadlines({ terminationDate: "2026-11-30", hasFsa: true, fsaRunOutDays: 60 }, TODAY), "benefits-fsa-claims")!;
    expect(item.dueDate).toBe("2027-01-29");
    expect(item.basis).toBe("calculated");
  });
});

describe("provenance on every item", () => {
  it("gives every source a tier and check date, and derives the site-wide date from the oldest", () => {
    const items = computeDeadlines(
      {
        terminationDate: "2026-11-30", age40Plus: true, groupLayoff: true, healthCoverageEnds: "2026-11-30", hasFsa: true,
        equityType: "ISOs", visaType: "H-1B", workState: "IL", has401kLoan: true, spouseHasPlan: "yes", returnEquipmentDeadline: "2026-12-10",
      },
      TODAY,
    );
    expect(items.length).toBeGreaterThan(10);
    for (const item of items) {
      expect(["primary", "secondary"]).toContain(item.source.tier);
      expect(item.source.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (item.source.tier === "secondary") expect(item.source.vendor).toBeTruthy();
    }
    expect(RULES_LAST_CHECKED).toBe("2026-11-27");
  });
});
