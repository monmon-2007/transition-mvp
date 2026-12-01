import { describe, expect, it } from "vitest";
import { parseDate, toISODate } from "@/lib/deadlines/dates";
import { loanOffsetDeadline } from "./loanOffset";

const d = (s: string) => parseDate(s)!;

describe("401(k) loan offset rollover deadline", () => {
  it("treats an offset tied to separation as a QPLO due on the return date, extended date second", () => {
    const r = loanOffsetDeadline({ separation: d("2026-06-15") })!;
    expect(r.kind).toBe("qplo");
    expect(r.offsetEstimated).toBe(true);
    expect(toISODate(r.dueDate)).toBe("2027-04-15");
    expect(toISODate(r.extendedDueDate!)).toBe("2027-10-15");
    expect(r.duePublished).toBe(false);
  });

  it("estimates the offset date from the plan's cure period, which can move it into the next tax year", () => {
    const r = loanOffsetDeadline({ separation: d("2026-12-15"), curePeriodDays: 45 })!;
    expect(toISODate(r.offsetDate)).toBe("2027-01-29");
    expect(r.offsetYear).toBe(2027);
    // 2027 figures aren't loaded: statutory April 15, never later than the IRS date.
    expect(toISODate(r.dueDate)).toBe("2028-04-15");
  });

  it("uses 60 days when the offset is more than 12 months after separation", () => {
    const r = loanOffsetDeadline({ separation: d("2026-11-30"), offsetDate: d("2027-12-20") })!;
    expect(r.kind).toBe("sixty_day");
    expect(toISODate(r.dueDate)).toBe("2028-02-18");
  });

  it("uses 60 days when the offset isn't tied to the job ending", () => {
    const r = loanOffsetDeadline({ separation: d("2026-11-30"), offsetDate: d("2026-12-31"), offsetReason: "other" })!;
    expect(r.kind).toBe("sixty_day");
    expect(toISODate(r.dueDate)).toBe("2027-03-01");
  });

  it("gives cash actually received its own 60 days", () => {
    const r = loanOffsetDeadline({ separation: d("2026-06-15"), cashReceivedDate: d("2026-07-01") })!;
    expect(toISODate(r.cashDue!)).toBe("2026-08-30");
  });

  it("needs a separation or offset date", () => {
    expect(loanOffsetDeadline({ separation: null })).toBeNull();
  });
});
