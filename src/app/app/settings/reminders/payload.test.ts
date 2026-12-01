import { describe, expect, it } from "vitest";
import { computeDeadlines, type DeadlineItem } from "@/lib/deadlines";
import { buildReminderPayload, isHealthRelated, MAX_DEADLINES, sameDeadlines, validateDeadlinePayload } from "./payload";
import { CALENDAR_NOTE_FIRST, CALENDAR_NOTE_SECOND, CONSENT_TEXT, looksLikeWorkAddress, PRICE_STRING } from "./copy";

const item = (over: Partial<DeadlineItem>): DeadlineItem =>
  ({
    id: "income-unemployment",
    category: "income",
    title: "File for unemployment benefits",
    dueDate: "2027-01-09",
    basis: "estimated",
    howCalculated: "",
    whatToDo: "",
    confirm: "",
    source: { label: "", url: "", tier: "primary", verifiedOn: "2026-11-27" },
    daysLeft: 7,
    urgency: "soon",
    ...over,
  }) as DeadlineItem;

describe("buildReminderPayload", () => {
  it("sends only the rule id, a generic title and the date of dated deadlines", () => {
    const { deadlines } = buildReminderPayload(
      [item({}), item({ id: "severance-revocation", dueDate: null, title: "7-day window" })],
      { healthConsent: true },
    );
    expect(deadlines).toEqual([{ rule_id: "income-unemployment", title: "File for unemployment benefits", due_date: "2027-01-09" }]);
    expect(Object.keys(deadlines[0]).sort()).toEqual(["due_date", "rule_id", "title"]);
  });

  it("holds back health dates without the health-data consent", () => {
    const items = [
      item({ id: "health-cobra-election", category: "health", title: "Earliest likely deadline to elect COBRA" }),
      item({ id: "health.spouse-plan-special-enrollment", category: "health", title: "Spouse's plan" }),
      item({ id: "benefits-fsa-claims", category: "benefits", title: "Submit health FSA claims" }),
      item({}),
    ];
    const without = buildReminderPayload(items, { healthConsent: false });
    expect(without.deadlines.map((d) => d.rule_id)).toEqual(["income-unemployment"]);
    expect(without.heldBack).toBe(3);
    const withConsent = buildReminderPayload(items, { healthConsent: true });
    expect(withConsent.deadlines).toHaveLength(4);
    expect(withConsent.heldBack).toBe(0);
  });

  it("drops bad ids and duplicates, cleans titles and caps the count", () => {
    const { deadlines } = buildReminderPayload(
      [item({ id: "Bad Id" }), item({ title: "  Line\none  " }), item({ title: "duplicate" })],
      { healthConsent: true },
    );
    expect(deadlines).toEqual([{ rule_id: "income-unemployment", title: "Line one", due_date: "2027-01-09" }]);
    const many = Array.from({ length: 80 }, (_, i) => item({ id: `rule-${i}` }));
    expect(buildReminderPayload(many, { healthConsent: true }).deadlines).toHaveLength(MAX_DEADLINES);
  });

  it("works on the real engine's output, with every id the backend accepts", () => {
    const items = computeDeadlines(
      {
        terminationDate: "2027-01-04",
        severanceSignDeadline: "2027-01-25",
        healthCoverageEnds: "2027-01-31",
        equityType: "ISO options",
        visaType: "H-1B",
        hasFsa: true,
        returnEquipmentDeadline: "2027-01-15",
      },
      new Date(2027, 0, 5),
    );
    const { deadlines, heldBack } = buildReminderPayload(items, { healthConsent: false });
    expect(deadlines.length).toBeGreaterThan(3);
    expect(heldBack).toBeGreaterThan(0);
    for (const d of deadlines) {
      expect(d.rule_id).toMatch(/^[a-z0-9][a-z0-9._:-]{0,79}$/);
      expect(d.title.length).toBeLessThanOrEqual(120);
      expect(d.due_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(isHealthRelated({ id: d.rule_id, category: "income" })).toBe(false);
    }
  });
});

describe("sameDeadlines", () => {
  const stored = [{ id: 1, ruleId: "income-unemployment", title: "File for unemployment benefits", dueDate: "2027-01-09", version: 1, done: false, daysLeft: 7 }];
  it("ignores order and compares id, title and date", () => {
    expect(sameDeadlines([{ rule_id: "income-unemployment", title: "File for unemployment benefits", due_date: "2027-01-09" }], stored)).toBe(true);
    expect(sameDeadlines([{ rule_id: "income-unemployment", title: "File for unemployment benefits", due_date: "2027-01-10" }], stored)).toBe(false);
    expect(sameDeadlines([], stored)).toBe(false);
  });
});

describe("validateDeadlinePayload", () => {
  it("accepts the contract and rejects anything else", () => {
    expect(validateDeadlinePayload({ deadlines: [{ rule_id: "pay.final-paycheck", title: "Final paycheck due", due_date: "2027-01-08" }] })).toHaveLength(1);
    expect(validateDeadlinePayload({ deadlines: [] })).toEqual([]);
    expect(validateDeadlinePayload(null)).toBeNull();
    expect(validateDeadlinePayload({ deadlines: "x" })).toBeNull();
    expect(validateDeadlinePayload({ deadlines: [{ rule_id: "x", title: "t", due_date: "01/08/2027" }] })).toBeNull();
    expect(validateDeadlinePayload({ deadlines: [{ rule_id: "../x", title: "t", due_date: "2027-01-08" }] })).toBeNull();
    expect(validateDeadlinePayload({ deadlines: [{ rule_id: "x", title: "   ", due_date: "2027-01-08" }] })).toBeNull();
    expect(validateDeadlinePayload({ deadlines: Array.from({ length: 61 }, () => ({ rule_id: "x", title: "t", due_date: "2027-01-08" })) })).toBeNull();
  });
});

describe("approved copy", () => {
  it("matches the report word for word", () => {
    expect(CONSENT_TEXT).toBe(
      "Email me reminders before my deadlines (up to one email a day, only on reminder days). Unsubscribe any time.",
    );
    expect(`${CALENDAR_NOTE_FIRST} ${CALENDAR_NOTE_SECOND}`).toBe(
      "Changes can take up to a day to appear in Google Calendar or Outlook. If a date changes close to its deadline, we'll also email you.",
    );
    expect(PRICE_STRING).toBe("$59 one-time (USD) · 90 days of access · no subscription, no auto-renew · 14-day full refund");
  });

  it("warns about likely work addresses", () => {
    expect(looksLikeWorkAddress("jo@acme-corp.com")).toBe(true);
    expect(looksLikeWorkAddress("jo@gmail.com")).toBe(false);
    expect(looksLikeWorkAddress("Jo@ICLOUD.com")).toBe(false);
    expect(looksLikeWorkAddress("not an email")).toBe(false);
  });
});
