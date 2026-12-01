import { describe, expect, it } from "vitest";
import { computeDeadlines, type DeadlineItem } from "./index";
import { addDays, parseDate, toISODate } from "./dates";
import { deadlineInputFromIntake, yesNo } from "./fromIntake";
import { parseUsState } from "../usStates";

const TODAY = new Date(2026, 2, 2); // March 2, 2026 (local)
const byId = (items: DeadlineItem[], id: string) => items.find((i) => i.id === id);

describe("parseDate", () => {
  it.each([
    ["2026-03-05", "2026-03-05"],
    ["2026-03-05T17:00:00Z", "2026-03-05"],
    ["03/05/2026", "2026-03-05"],
    ["3/5/26", "2026-03-05"],
    ["March 5, 2026", "2026-03-05"],
    ["Mar 5 2026", "2026-03-05"],
    ["5 March 2026", "2026-03-05"],
  ])("parses %s", (input, expected) => {
    expect(toISODate(parseDate(input)!)).toBe(expected);
  });

  it.each(["", "30 days after signing", "2026-02-31", "13/01/2026", "Smarch 5, 2026"])(
    "rejects %s",
    (input) => expect(parseDate(input)).toBeNull(),
  );

  it("adds days across month and DST boundaries without drift", () => {
    expect(toISODate(addDays(parseDate("2026-03-01")!, 60))).toBe("2026-04-30");
  });
});

describe("parseUsState", () => {
  it.each([
    ["New York", "NY"],
    ["the laws of the State of New Jersey", "NJ"],
    ["Texas", "TX"],
    ["Austin, TX", "TX"],
    ["West Virginia", "WV"],
    ["Virginia", "VA"],
    ["Arkansas", "AR"],
    ["Kansas City, Kansas", "KS"],
  ])("%s → %s", (text, code) => expect(parseUsState(text)).toBe(code));

  it("ignores lower-case words that look like codes", () => {
    expect(parseUsState("remote or in office")).toBeNull();
  });
});

describe("computeDeadlines", () => {
  it("uses the agreement's own signing deadline when there is one", () => {
    const items = computeDeadlines(
      { terminationDate: "2026-02-27", severanceSignDeadline: "2026-03-20", releaseRequired: true },
      TODAY,
    );
    const sign = byId(items, "severance-sign")!;
    expect(sign.dueDate).toBe("2026-03-20");
    expect(sign.basis).toBe("document");
    expect(sign.daysLeft).toBe(18);
    expect(byId(items, "severance-review-period")).toBeUndefined();
  });

  it("applies the OWBPA 21/45-day minimum for workers 40+", () => {
    const individual = computeDeadlines(
      { terminationDate: "2026-02-27", severanceReceivedDate: "2026-02-27", releaseRequired: true, age40Plus: true, groupLayoff: false },
      TODAY,
    );
    const review = byId(individual, "severance-review-period")!;
    expect(review.dueDate).toBe("2026-03-20");
    expect(review.basis).toBe("calculated");
    expect(review.appliesIf).toBeUndefined();

    const group = computeDeadlines(
      { terminationDate: "2026-02-27", severanceReceivedDate: "2026-02-27", releaseRequired: true, age40Plus: true, groupLayoff: true },
      TODAY,
    );
    expect(byId(group, "severance-review-period")!.dueDate).toBe("2026-04-13");
  });

  it("marks the OWBPA period as an estimate and conditional when age is unknown", () => {
    const review = byId(computeDeadlines({ terminationDate: "2026-02-27" }, TODAY), "severance-review-period")!;
    expect(review.basis).toBe("estimated");
    expect(review.appliesIf).toMatch(/40 or older/);
  });

  it("skips OWBPA items for workers under 40", () => {
    const items = computeDeadlines({ terminationDate: "2026-02-27", age40Plus: false, releaseRequired: true }, TODAY);
    expect(byId(items, "severance-review-period")).toBeUndefined();
    expect(byId(items, "severance-revocation")).toBeUndefined();
    expect(byId(items, "severance-find-deadline")!.basis).toBe("undated");
  });

  it("counts COBRA and Marketplace windows from the coverage end date", () => {
    const items = computeDeadlines({ terminationDate: "2026-02-27", healthCoverageEnds: "2026-02-28" }, TODAY);
    expect(byId(items, "health-cobra-election")!.dueDate).toBe("2026-04-29");
    expect(byId(items, "health-marketplace")!.dueDate).toBe("2026-04-29");
    expect(byId(items, "health-cobra-election")!.basis).toBe("calculated");
  });

  it("assumes coverage ends at month end when no date is given", () => {
    const cobra = byId(computeDeadlines({ terminationDate: "2026-02-10" }, TODAY), "health-cobra-election")!;
    expect(cobra.dueDate).toBe("2026-04-29"); // Feb 28 + 60
    expect(cobra.basis).toBe("estimated");
  });

  it("estimates a 90-day plan window, keeps the ISO date apart, and uses a stated deadline when known", () => {
    const items = computeDeadlines({ terminationDate: "2026-02-27", equityType: "ISOs" }, TODAY);
    const plan = byId(items, "equity.option-plan-deadline")!;
    expect(plan.dueDate).toBe("2026-05-28");
    expect(plan.basis).toBe("estimated");
    // ISO date: earlier of Feb 27 + 3 months (May 27) and Feb 27 + 90 days (May 28).
    const iso = byId(items, "equity.iso-tax-date")!;
    expect(iso.dueDate).toBe("2026-05-27");
    expect(iso.basis).toBe("calculated");

    const stated = byId(
      computeDeadlines({ terminationDate: "2026-02-27", equityType: "ISOs", exerciseDeadline: "2026-08-27" }, TODAY),
      "equity.option-plan-deadline",
    )!;
    expect(stated.dueDate).toBe("2026-08-27");
    expect(stated.basis).toBe("document");
  });

  it("skips the ISO date for NSO-only grants", () => {
    const items = computeDeadlines({ terminationDate: "2026-02-27", equityType: "NSOs" }, TODAY);
    expect(byId(items, "equity.option-plan-deadline")).toBeDefined();
    expect(byId(items, "equity.iso-tax-date")).toBeUndefined();
  });

  it("ignores RSUs for exercise deadlines", () => {
    const items = computeDeadlines({ terminationDate: "2026-02-27", equityType: "RSUs" }, TODAY);
    expect(byId(items, "equity.option-plan-deadline")).toBeUndefined();
    expect(byId(items, "equity.iso-tax-date")).toBeUndefined();
  });

  it.each(["H-1B", "h1b", "L-1A", "O-1", "TN"])("gives a 60-day grace period for %s", (visa) => {
    const item = byId(computeDeadlines({ terminationDate: "2026-02-27", visaType: visa }, TODAY), "immigration-grace-period")!;
    expect(item.dueDate).toBe("2026-04-28");
  });

  it("asks about the visa when the user is on one but didn't say which", () => {
    const items = computeDeadlines({ terminationDate: "2026-02-27", onWorkVisa: true }, TODAY);
    expect(byId(items, "immigration-check")!.basis).toBe("undated");
  });

  it("sorts overdue first, then by date, with undated items last, and sets urgency", () => {
    const items = computeDeadlines(
      { terminationDate: "2026-01-02", severanceSignDeadline: "2026-03-04", releaseRequired: true },
      TODAY,
    );
    const dated = items.filter((i) => i.dueDate);
    expect(dated.map((i) => i.dueDate)).toEqual([...dated.map((i) => i.dueDate)].sort());
    expect(items.at(-1)!.dueDate).toBeNull();
    expect(byId(items, "income-unemployment")!.urgency).toBe("overdue");
    expect(byId(items, "severance-sign")!.urgency).toBe("urgent");
  });

  it("returns nothing date-based when there is no separation date", () => {
    const items = computeDeadlines({}, TODAY);
    expect(items.every((i) => i.dueDate === null)).toBe(true);
  });

  it("cites a source for every item", () => {
    const items = computeDeadlines(
      { terminationDate: "2026-02-27", equityType: "options", visaType: "H-1B", hasFsa: true, returnEquipmentDeadline: "2026-03-06" },
      TODAY,
    );
    for (const item of items) expect(item.source.label).toBeTruthy();
  });
});

describe("deadlineInputFromIntake", () => {
  it("maps yes/no answers and benefit fields", () => {
    expect(yesNo("Yes")).toBe(true);
    expect(yesNo("no")).toBe(false);
    expect(yesNo("not sure")).toBeNull();

    const input = deadlineInputFromIntake({
      terminationDate: "2026-02-27",
      healthActive: "no",
      hsaFsa: "FSA",
      tiedToVisa: "yes",
      visaType: "H-1B",
      releaseRequired: "yes",
    });
    expect(input.healthCoverageEnds).toBe("2026-02-27");
    expect(input.hasFsa).toBe(true);
    expect(input.onWorkVisa).toBe(true);
    expect(input.releaseRequired).toBe(true);
    expect(input.age40Plus).toBeNull();
  });
});

describe("rule sources and notices", () => {
  it("cites a statute or regulation for every rule-based item", () => {
    const items = computeDeadlines(
      {
        terminationDate: "2026-02-27", releaseRequired: true, age40Plus: true, groupLayoff: false,
        severanceReceivedDate: "2026-02-27", equityType: "ISOs", visaType: "H-1B", hasFsa: true,
      },
      TODAY,
    );
    for (const item of items) {
      if (item.source.url) expect(item.source.citation, item.id).toBeTruthy();
    }
  });

  it("warns that the visa grace period may be eliminated", () => {
    const item = byId(computeDeadlines({ terminationDate: "2026-02-27", visaType: "H-1B" }, TODAY), "immigration-grace-period")!;
    expect(item.notice).toMatch(/proposed/i);
  });

  it("records when the rules were last checked", async () => {
    const { RULES_LAST_CHECKED } = await import("./index");
    expect(RULES_LAST_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("date edge cases", () => {
  it("handles leap days", () => {
    const items = computeDeadlines({ terminationDate: "2028-02-29", healthCoverageEnds: "2028-02-29" }, new Date(2028, 1, 29));
    expect(byId(items, "health-cobra-election")!.dueDate).toBe("2028-04-29");
  });

  it("crosses the new year", () => {
    const items = computeDeadlines(
      { terminationDate: "2026-12-31", severanceReceivedDate: "2026-12-31", releaseRequired: true, age40Plus: true, groupLayoff: false },
      new Date(2026, 11, 31),
    );
    expect(byId(items, "severance-review-period")!.dueDate).toBe("2027-01-21");
  });

  it("counts from a coverage end date that falls mid-month", () => {
    const items = computeDeadlines({ terminationDate: "2026-03-10", healthCoverageEnds: "2026-03-15" }, TODAY);
    expect(byId(items, "health-marketplace")!.dueDate).toBe("2026-05-14");
  });

  it("counts the review period from a receipt date after the last day", () => {
    const items = computeDeadlines(
      { terminationDate: "2026-02-27", severanceReceivedDate: "2026-03-05", releaseRequired: true, age40Plus: true, groupLayoff: false },
      TODAY,
    );
    expect(byId(items, "severance-review-period")!.dueDate).toBe("2026-03-26");
  });

  it("ignores unparseable dates instead of guessing", () => {
    const items = computeDeadlines({ terminationDate: "sometime in March", exerciseDeadline: "90 days" }, TODAY);
    expect(items.every((i) => i.dueDate === null)).toBe(true);
  });
});
