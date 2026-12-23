import { describe, expect, it } from "vitest";
import { safeNextPath } from "./nextPath";
import { AGREEMENT_START_HREF } from "./severance/startLink";

describe("safeNextPath", () => {
  it("keeps paths on this site, with their query", () => {
    expect(safeNextPath("/agreement")).toBe("/agreement");
    expect(safeNextPath("/app/deadlines?from=email&x=1")).toBe("/app/deadlines?from=email&x=1");
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "/a\nb", "", null, undefined])(
    "sends %j to the default page",
    (raw) => {
      expect(safeNextPath(raw)).toBe("/onboarding");
    },
  );

  it("takes the public upload link to the agreement page after sign-up", () => {
    const params = new URL(AGREEMENT_START_HREF, "https://www.novapivots.com").searchParams;
    expect(params.get("mode")).toBe("register");
    expect(safeNextPath(params.get("next"))).toBe("/agreement");
  });
});
