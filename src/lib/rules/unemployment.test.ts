import { describe, expect, it } from "vitest";
import { uiMaxSource, uiRow, uiStates, uiSummary } from "./unemployment";

const DEC_31 = "2026-12-31";
const JAN_1 = "2027-01-01";

describe("announced unemployment maximums", () => {
  it.each([
    ["NJ", 905, 937],
    ["MI", 530, 614],
    ["OK", 649, 703],
  ])("switches %s from %i to %i on January 1, 2027", (code, before, after) => {
    expect(uiRow(code, DEC_31)!.wbaMax).toEqual([before]);
    expect(uiRow(code, JAN_1)!.wbaMax).toEqual([after]);
  });

  it("says who gets the new amount and names the state's source", () => {
    expect(uiSummary("NJ", JAN_1)!.maxSentence).toBe(
      "Maximum weekly benefit: $937 as of January 1, 2027 ($905 before that), for up to 26 weeks, so up to $24,362 if you qualify for the maximum (NJ Department of Labor, December 2026).",
    );
    expect(uiSummary("MI", JAN_1)!.maxSentence).toContain("$614 for claims filed on or after January 1, 2027 (earlier claims stay at $530)");
    expect(uiSummary("NJ", DEC_31)!.maxSentence).toContain("$905, for up to 26 weeks");
    expect(uiMaxSource("NJ", DEC_31)).toBeNull();
    expect(uiMaxSource("NJ", JAN_1)!.url).toMatch(/^https:\/\/nj\.gov\//);
  });

  it("leaves states without an announcement alone, and gives every announcement a source", () => {
    expect(uiRow("CA", JAN_1)).toEqual(uiRow("CA", DEC_31));
    for (const s of uiStates()) {
      const next = uiRow(s, DEC_31)!.next;
      if (!next) continue;
      expect(next.from, s).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(next.url, s).toMatch(/^https:\/\//);
      expect(next.wbaMax[0], s).toBeGreaterThan(uiRow(s, DEC_31)!.wbaMax[0]);
    }
  });
});
