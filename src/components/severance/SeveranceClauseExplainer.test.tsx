import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { explainClauses, GENERAL_LAWYER_QUESTIONS } from "@/lib/severance/clauses";
import SeveranceClauseExplainer from "./SeveranceClauseExplainer";

vi.mock("next-auth/react", () => ({ useSession: () => ({ status: "authenticated", data: null }) }));

const intake = {
  severanceAmount: "$24,000",
  releaseRequired: "yes",
  nonCompete: "yes",
  equityType: "ISOs",
  exerciseDeadline: "2027-03-31",
};
const clauses = explainClauses(intake);
const byId = (id: string) => clauses.find((c) => c.id === id)!;

/** Text as a reader sees it, so apostrophes match the source strings. */
const render = (hasPass: boolean) =>
  renderToStaticMarkup(<SeveranceClauseExplainer intake={intake} hasPass={hasPass} />)
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

describe("SeveranceClauseExplainer", () => {
  it("without a pass, leaves paid explanations out of the page and offers the pass once", () => {
    const text = render(false);
    for (const id of ["payment", "release"]) expect(text).toContain(byId(id).meaning);
    for (const id of ["non-compete", "equity"]) {
      expect(text).toContain(byId(id).title);
      expect(text).not.toContain(byId(id).meaning);
      for (const q of byId(id).questions) if (!GENERAL_LAWYER_QUESTIONS.includes(q)) expect(text).not.toContain(q);
    }
    expect(text.split("Get the Transition Pass")).toHaveLength(2);
  });

  it("without a pass, still shows every date and the general lawyer questions", () => {
    const text = render(false);
    expect(text).toContain("2027-03-31");
    for (const q of GENERAL_LAWYER_QUESTIONS) expect(text).toContain(q);
  });

  it("with a pass, explains every term and shows no offer", () => {
    const text = render(true);
    for (const c of clauses) expect(text).toContain(c.meaning);
    expect(text).not.toContain("Get the Transition Pass");
  });
});
