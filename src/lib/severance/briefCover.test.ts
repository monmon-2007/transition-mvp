import { describe, expect, it } from "vitest";
import { briefEmployer } from "./briefCover";
import type { BriefData } from "./types";

const brief = (entered: string | null, read?: string | null) =>
  ({ cover: { employer: entered }, agreements: read === undefined ? [] : [{ header: { employer: read } }] }) as unknown as BriefData;

describe("the employer on the brief's cover", () => {
  it("uses the name read from the agreement when none was entered, and says so", () => {
    expect(briefEmployer(brief(null, "Example Robotics, Inc."))).toBe("Example Robotics, Inc. (from the agreement)");
    expect(briefEmployer(brief("  ", "Example Robotics, Inc."))).toBe("Example Robotics, Inc. (from the agreement)");
  });

  it("keeps what the user entered", () => {
    expect(briefEmployer(brief("Acme", "Example Robotics, Inc."))).toBe("Acme");
  });

  it("stays blank when neither has it", () => {
    expect(briefEmployer(brief(null))).toBeNull();
    expect(briefEmployer(brief(null, null))).toBeNull();
    expect(briefEmployer({ cover: { employer: null }, agreements: [{ header: null }] } as unknown as BriefData)).toBeNull();
  });
});
