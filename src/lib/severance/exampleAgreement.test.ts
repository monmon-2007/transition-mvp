import { describe, expect, it } from "vitest";
import { CLAUSE_LIBRARY } from "./clauseLibrary";
import {
  EXAMPLE_CLAUSES, EXAMPLE_DATES, EXAMPLE_DATES_IN_ORDER, EXAMPLE_HEADER, EXAMPLE_INTRO, EXAMPLE_PARTIES, EXAMPLE_QUESTIONS, EXAMPLE_SECTIONS,
} from "./exampleAgreement";

const agreement = [EXAMPLE_INTRO, ...EXAMPLE_SECTIONS.map((s) => s.text)].join(" ");
const spelled = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

describe("the public example", () => {
  it("quotes only words that are in the agreement shown", () => {
    for (const d of EXAMPLE_DATES) expect(agreement, d.label).toContain(d.sourceQuote);
    for (const c of EXAMPLE_CLAUSES) {
      const number = Number.parseInt(c.section!, 10);
      expect(EXAMPLE_SECTIONS[number - 1].text, c.title).toContain(c.quote);
    }
  });

  it("lists every calendar date in the agreement, and no others", () => {
    const inText = [...new Set(agreement.match(/[A-Z][a-z]+ \d{1,2}, \d{4}/g))].sort();
    const listed = EXAMPLE_DATES.flatMap((d) => (d.date ? [spelled(d.date)] : [])).sort();
    expect(listed).toEqual(inText);
  });

  it("covers every section and uses real clause types", () => {
    expect(new Set(EXAMPLE_CLAUSES.map((c) => Number.parseInt(c.section!, 10))).size).toBe(EXAMPLE_SECTIONS.length);
    for (const c of EXAMPLE_CLAUSES) expect(CLAUSE_LIBRARY).toHaveProperty(c.clauseType);
    expect(EXAMPLE_QUESTIONS.every(Boolean)).toBe(true);
  });

  it("states the same payment and law as the agreement", () => {
    expect(agreement).toContain(EXAMPLE_HEADER.consideration.amount);
    expect(agreement).toContain(EXAMPLE_HEADER.governingLaw);
  });

  it("is clearly made up", () => {
    expect(`${EXAMPLE_PARTIES.employer} ${EXAMPLE_PARTIES.employee}`).toMatch(/Example .*Sample/);
  });

  it("puts dates in order, with the ones that depend on signing last", () => {
    const dates = EXAMPLE_DATES_IN_ORDER.map((d) => d.date);
    const dated = dates.filter(Boolean);
    expect(dates.slice(0, dated.length)).toEqual([...dated].sort());
  });
});
