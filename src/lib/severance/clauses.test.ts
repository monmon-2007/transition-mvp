import { describe, expect, it } from "vitest";
import { explainClauses, intakeFromExtractedFields, splitByAccess } from "./clauses";

const VERDICT = /\b(you should (not )?sign|don't sign|do not sign|unfair|below (market|typical|median)|unenforceable|is enforceable|good deal|bad deal)\b/i;

describe("explainClauses", () => {
  it("returns nothing for an empty intake", () => {
    expect(explainClauses(null)).toEqual([]);
    expect(explainClauses({})).toEqual([]);
  });

  it("explains each clause that is present, and skips ones marked no", () => {
    const ids = explainClauses({
      severanceAmount: "$24,000",
      releaseRequired: "yes",
      nonCompete: "yes",
      nonCompeteDuration: "6 months",
      nonSolicit: "no",
      governingLaw: "California",
    }).map((c) => c.id);
    expect(ids).toEqual(["payment", "release", "non-compete", "governing-law"]);
  });

  it("never gives verdicts on fairness, signing or enforceability", () => {
    const clauses = explainClauses({
      severanceAmount: "$1", releaseRequired: "yes", nonCompete: "yes", nonSolicit: "yes",
      nonDisparagement: "yes", confidentialityObligation: "yes", cobraMentioned: "yes",
      bonusOwed: "yes", equityType: "ISOs", outplacementProvided: "yes",
      returnEquipmentDeadline: "2026-03-06", governingLaw: "Texas",
    });
    expect(clauses.length).toBeGreaterThan(8);
    for (const c of clauses) {
      expect(c.meaning).not.toMatch(VERDICT);
      for (const q of c.questions) expect(q).not.toMatch(VERDICT);
      expect(c.questions.length).toBeGreaterThan(0);
    }
  });
});

describe("splitByAccess", () => {
  const clauses = explainClauses({
    severanceAmount: "$24,000", releaseRequired: "yes", nonCompete: "yes", equityType: "ISOs", exerciseDeadline: "2027-03-31",
  });

  it("explains only the payment and the release without a pass, and lists the rest", () => {
    const { explained, locked } = splitByAccess(clauses, false);
    expect(explained.map((c) => c.id)).toEqual(["payment", "release"]);
    expect(locked.map((c) => c.id)).toEqual(["non-compete", "equity"]);
    for (const c of locked) expect(Object.keys(c).sort()).toEqual(["found", "id", "title"]);
  });

  it("keeps dates visible on locked terms", () => {
    expect(splitByAccess(clauses, false).locked.find((c) => c.id === "equity")!.found).toContain("2027-03-31");
  });

  it("explains everything with a pass", () => {
    expect(splitByAccess(clauses, true)).toEqual({ explained: clauses, locked: [] });
  });
});

describe("intakeFromExtractedFields", () => {
  it("maps analysis booleans to yes/no", () => {
    const intake = intakeFromExtractedFields({
      releaseRequired: { value: "true" },
      nonCompeteMentioned: { value: "false" },
      severanceAmount: { value: "$10,000" },
    });
    expect(intake.releaseRequired).toBe("yes");
    expect(intake.nonCompete).toBe("no");
    expect(explainClauses(intake).map((c) => c.id)).toEqual(["payment", "release"]);
  });
});
