import { describe, expect, it } from "vitest";
import { computeCobra, cobraMaximumEnd } from "./cobra";
import { computeReviewPeriod } from "./reviewPeriod";
import { computeGracePeriod, GRACE_CLASSIFICATIONS } from "./gracePeriod";
import { buildDateFragment, readDateFragment, shareableLink } from "./fragment";
import { parseDate, toISODate } from "@/lib/deadlines/dates";

const TODAY = new Date(Date.UTC(2026, 11, 1)); // Dec 1, 2026
const byId = <T extends { id: string }>(items: T[], id: string) => items.find((i) => i.id === id);

describe("COBRA deadline calculator", () => {
  it("counts 60 days from coverage end when there's no notice date", () => {
    const r = computeCobra({ coverageEnd: "2027-01-31" }, TODAY);
    expect(r.electionDeadline).toBe("2027-04-01");
    expect(r.marketplaceDeadline).toBe("2027-04-01");
    expect(byId(r.items, "health-cobra-election")!.title).toBe("Earliest likely deadline to elect COBRA");
    expect(r.latestFirstPayment).toBe("2027-05-16");
  });

  it("counts from the later of coverage end and the election notice", () => {
    const later = computeCobra({ coverageEnd: "2027-01-31", noticeDate: "2027-02-10" }, TODAY);
    expect(later.electionDeadline).toBe("2027-04-11");
    expect(byId(later.items, "health-cobra-election")!.basis).toBe("calculated");
    // A notice given before coverage ends doesn't shorten anything.
    const earlier = computeCobra({ coverageEnd: "2027-01-31", noticeDate: "2027-01-20" }, TODAY);
    expect(earlier.electionDeadline).toBe("2027-04-01");
  });

  it("dates the first premium 45 days after the election date", () => {
    const r = computeCobra({ coverageEnd: "2027-01-31", noticeDate: "2027-02-10", electionDate: "2027-03-01" }, TODAY);
    expect(r.firstPaymentDue).toBe("2027-04-15");
    expect(byId(r.items, "health-cobra-payment")!.dueDate).toBe("2027-04-15");
    expect(r.errors).toEqual([]);
    const late = computeCobra({ coverageEnd: "2027-01-31", electionDate: "2027-04-02" }, TODAY);
    expect(late.errors[0]).toMatch(/after the election deadline/);
  });

  it("estimates the 18-month maximum, month-end safe", () => {
    const end = (iso: string) => toISODate(cobraMaximumEnd(parseDate(iso)!));
    expect(end("2027-01-31")).toBe("2028-07-31");
    expect(end("2026-11-30")).toBe("2028-05-31");
    expect(end("2027-01-15")).toBe("2028-07-15");
    expect(end("2027-08-31")).toBe("2029-02-28");
    expect(end("2026-08-31")).toBe("2028-02-29"); // leap year
    expect(computeCobra({ coverageEnd: "2027-01-31" }, TODAY).maximumEnd).toBe("2028-07-31");
  });

  it("handles 29 Feb and returns nothing for missing input", () => {
    expect(computeCobra({ coverageEnd: "2028-02-29" }, TODAY).electionDeadline).toBe("2028-04-29");
    expect(computeCobra({ coverageEnd: null }, TODAY).items).toEqual([]);
    expect(computeCobra({ coverageEnd: "2027-02-30" }, TODAY).items).toEqual([]);
  });

  it("returns valid deadline items with sources", () => {
    const r = computeCobra({ coverageEnd: "2027-01-31", electionDate: "2027-02-15" }, TODAY);
    for (const item of r.items) {
      expect(item.source.url).toMatch(/^https:\/\//);
      expect(item.source.tier).toBe("primary");
    }
    expect(r.items.map((i) => i.dueDate)).toEqual([...r.items.map((i) => i.dueDate)].sort());
  });
});

describe("Severance review-period calculator", () => {
  it("gives 21 days for an individual offer and 7 days to revoke", () => {
    const r = computeReviewPeriod({ received: "2027-03-02", program: "individual", age40: "yes", newYork: "no", signed: "2027-03-10" }, TODAY);
    expect(r.applies).toBe(true);
    expect(r.reviewEnds).toBe("2027-03-23");
    expect(r.revokeBy).toBe("2027-03-17");
    expect(r.signedEarly).toBe(true);
    expect(r.checklist).toBeNull();
  });

  it("gives 45 days and the disclosure checklist for a group program", () => {
    const r = computeReviewPeriod({ received: "2027-01-15", program: "group", age40: "yes", newYork: "no" }, TODAY);
    expect(r.reviewEnds).toBe("2027-03-01");
    expect(r.revokeBy).toBeNull();
    expect(r.checklist?.items).toHaveLength(5);
  });

  it("covers month ends and leap days", () => {
    expect(computeReviewPeriod({ received: "2027-01-31", program: "individual", age40: "yes", newYork: "no" }, TODAY).reviewEnds).toBe("2027-02-21");
    expect(computeReviewPeriod({ received: "2026-11-30", program: "group", age40: "yes", newYork: "no" }, TODAY).reviewEnds).toBe("2027-01-14");
    expect(computeReviewPeriod({ received: "2028-02-29", program: "individual", age40: "yes", newYork: "no" }, TODAY).reviewEnds).toBe("2028-03-21");
  });

  it("says the periods don't apply under 40 and waits for answers", () => {
    expect(computeReviewPeriod({ received: "2027-03-02", program: "group", age40: "no", newYork: "no" }, TODAY).applies).toBe(false);
    expect(computeReviewPeriod({ received: "2027-03-02", program: null, age40: "yes", newYork: "no" }, TODAY).applies).toBeNull();
  });

  it("gives workers under 40 in New York 21 days, then 7 to revoke, in a group or alone", () => {
    for (const program of [null, "individual", "group"] as const) {
      const r = computeReviewPeriod({ received: "2027-01-31", program, age40: "no", newYork: "yes", signed: "2027-02-10" }, TODAY);
      expect(r).toMatchObject({ applies: true, rule: "new-york", reviewEnds: "2027-02-21", revokeBy: "2027-02-17", signedEarly: true, checklist: null, errors: [] });
      const review = byId(r.items, "severance-review-period")!;
      expect(review.source.citation).toBe("N.Y. Labor Law § 215-d");
      expect(review.basis).toBe("estimated"); // the start date isn't settled
      expect(r.notice).toContain("that change hasn't passed");
      for (const item of r.items) expect(item.appliesIf).toContain("start date may change");
    }
  });

  it("leaves the revocation date open until a New York worker signs", () => {
    const r = computeReviewPeriod({ received: "2027-01-31", program: null, age40: "no", newYork: "yes" }, TODAY);
    expect(r.revokeBy).toBeNull();
    expect(byId(r.items, "severance-revocation")?.basis).toBe("undated");
  });

  it("says when an agreement came before New York's law was signed", () => {
    const notice = (received: string) => computeReviewPeriod({ received, program: null, age40: "no", newYork: "yes" }, TODAY).notice;
    expect(notice("2026-12-13")).toContain("before the law was signed");
    expect(notice("2026-12-14")).not.toContain("before the law was signed");
  });

  it("keeps the longer federal periods for New York workers 40 and older", () => {
    const r = computeReviewPeriod({ received: "2027-01-15", program: "group", age40: "yes", newYork: "yes" }, TODAY);
    expect(r).toMatchObject({ rule: "federal", notice: null, reviewEnds: "2027-03-01" });
  });

  it("asks where someone under 40 worked before answering", () => {
    expect(computeReviewPeriod({ received: "2027-03-02", program: null, age40: "no", newYork: null }, TODAY).applies).toBeNull();
    const early = computeReviewPeriod({ received: "2027-03-02", program: null, age40: "no", newYork: "yes", signed: "2027-03-01" }, TODAY);
    expect(early.errors).toHaveLength(1);
    expect(early.revokeBy).toBeNull();
  });

  it("flags a signing date before receipt", () => {
    const r = computeReviewPeriod({ received: "2027-03-02", program: "individual", age40: "yes", newYork: "no", signed: "2027-03-01" }, TODAY);
    expect(r.errors).toHaveLength(1);
    expect(r.revokeBy).toBeNull();
  });
});

describe("Grace-period calculator", () => {
  it("takes the earlier of 60 days and the authorized stay", () => {
    expect(computeGracePeriod({ classification: "H-1B", lastDay: "2027-01-31", stayEnd: "2028-10-01" }, TODAY).end).toBe("2027-04-01");
    const short = computeGracePeriod({ classification: "TN", lastDay: "2027-01-31", stayEnd: "2027-03-15" }, TODAY);
    expect(short.end).toBe("2027-03-15");
    expect(short.limitedByStay).toBe(true);
    expect(computeGracePeriod({ classification: "L-1", lastDay: "2027-01-31" }, TODAY).end).toBe("2027-04-01");
  });

  it("covers every classification in the rule", () => {
    for (const c of GRACE_CLASSIFICATIONS) {
      expect(computeGracePeriod({ classification: c, lastDay: "2026-12-31" }, TODAY).end, c).toBe("2027-03-01");
    }
  });

  it("flags a stay that ends before the last day", () => {
    expect(computeGracePeriod({ classification: "O-1", lastDay: "2027-01-31", stayEnd: "2027-01-01" }, TODAY).errors).toHaveLength(1);
  });
});

describe("URL fragments", () => {
  it("keeps only real dates under allowed keys", () => {
    expect(readDateFragment("#d=2027-01-15&n=2027-02-30&x=2027-01-01&e=hello", ["d", "n", "e"])).toEqual({ d: "2027-01-15" });
    expect(buildDateFragment({ d: "2027-01-15", n: "", e: null }, ["d", "n", "e"])).toBe("d=2027-01-15");
  });

  it("puts dates after the #, never in the query", () => {
    const link = shareableLink("https://www.novapivots.com", "/tools/cobra-deadline-calculator", { d: "2027-01-31", n: "2027-02-10" }, ["d", "n"]);
    expect(link).toBe("https://www.novapivots.com/tools/cobra-deadline-calculator#d=2027-01-31&n=2027-02-10");
    expect(new URL(link).search).toBe("");
  });
});
