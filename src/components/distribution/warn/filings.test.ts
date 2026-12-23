import { describe, expect, it } from "vitest";
import { countyLabel, effectiveDateNote, filingLabel } from "./filings";

describe("filing wording", () => {
  it("calls only amendments amendments", () => {
    expect(filingLabel({ relation: "original" }, 0)).toBe("Original notice");
    expect(filingLabel({ relation: "additional-site" }, 1)).toBe("Another site");
    expect(filingLabel({ relation: "additional-round" }, 2)).toBe("Additional layoffs");
    expect(filingLabel({ relation: "amendment" }, 3)).toBe("Amendment");
  });

  it("stays neutral for data without a relation", () => {
    expect([0, 1, 2].map((i) => filingLabel({}, i))).toEqual(["Original notice", "Filing 2", "Filing 3"]);
  });

  it("says a date was first filed differently only when it was amended", () => {
    expect(effectiveDateNote([{ relation: "original" }, { relation: "amendment" }], "Jan 1")).toContain("first filed as Jan 1");
    expect(effectiveDateNote([{ relation: "original" }, { relation: "additional-site" }], "Jan 1")).toContain("the first filing says Jan 1");
    expect(effectiveDateNote([{}, {}], "Jan 1")).toContain("the first filing says Jan 1");
  });

  it("adds County once", () => {
    expect(["Alameda County", "Kings", "Cook County "].map(countyLabel)).toEqual(["Alameda County", "Kings County", "Cook County"]);
  });
});
