import { describe, expect, it } from "vitest";
import { computeDeadlines } from "./index";
import { buildDeadlinesIcs } from "./ics";

const TODAY = new Date(2026, 2, 2);
const NOW = new Date("2026-03-02T12:00:00Z");

describe("buildDeadlinesIcs", () => {
  const items = computeDeadlines(
    { terminationDate: "2026-02-27", severanceSignDeadline: "2026-03-20", releaseRequired: true, visaType: "H-1B" },
    TODAY,
  );
  const ics = buildDeadlinesIcs(items, NOW);

  it("is a valid calendar with CRLF line endings", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });

  it("adds one all-day event with a 3-day reminder per dated deadline only", () => {
    const dated = items.filter((i) => i.dueDate).length;
    expect(ics.match(/BEGIN:VEVENT/g)!.length).toBe(dated);
    expect(ics.match(/TRIGGER:-P3D/g)!.length).toBe(dated);
    expect(ics).toContain("DTSTART;VALUE=DATE:20260320");
    expect(ics).toContain("DTEND;VALUE=DATE:20260321");
  });

  it("escapes commas and semicolons and includes the visa notice", () => {
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toMatch(/proposed in September 2026 to end this grace period/);
    expect(unfolded).not.toMatch(/[^\\],(?=[^\r\n]*\r\nTRANSP)/);
  });
});
