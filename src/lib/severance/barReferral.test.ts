import { describe, expect, it } from "vitest";
import data from "@/data/bar_lrs.json";
import { ALL_BAR_REFERRALS, BAR_FALLBACK, barReferralFor, findingALawyerParts, stateFromText, verifiedMonthYear } from "./barReferral";

describe("bar_lrs.json", () => {
  it("has a row for every state and DC with the spec's fields", () => {
    expect(ALL_BAR_REFERRALS).toHaveLength(51);
    for (const r of ALL_BAR_REFERRALS) {
      expect(r).toHaveProperty("state");
      expect(r).toHaveProperty("url");
      expect(r).toHaveProperty("fee_note");
      expect(r).toHaveProperty("last_verified");
    }
  });

  it("marks a fee note verified only with the bar's page, its words and a date", () => {
    for (const r of ALL_BAR_REFERRALS.filter((x) => x.verified)) {
      expect(r.url).toMatch(/^https:\/\//);
      expect(r.fee_note).toBeTruthy();
      expect(r.fee_source_quote).toBeTruthy();
      expect(r.last_verified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (const r of ALL_BAR_REFERRALS.filter((x) => !x.verified)) {
      expect(r.fee_note).toBeNull();
    }
    expect(data.general.examples.every((s) => ALL_BAR_REFERRALS.find((r) => r.state === s)?.verified)).toBe(true);
  });

  it("falls back to the general directory for unverified states", () => {
    expect(barReferralFor("FL")?.url).toBe("https://www.floridabar.org/public/lrs/");
    expect(barReferralFor("texas")).toBeNull();
    expect(BAR_FALLBACK.url).toMatch(/^https:\/\//);
  });

  it("fills the approved sentence's month and leaves the link to the page", () => {
    expect(verifiedMonthYear("2026-12-01")).toBe("December 2026");
    const { before, after } = findingALawyerParts();
    expect(before).toBe("Many bar referral services charge $25–$50 for a first 30-minute consult (verified December 2026). Your state bar's service: ");
    expect(after).toBe(". We aren't paid for this link.");
  });

  it("reads a state from governing-law text", () => {
    expect(stateFromText("the laws of the State of New York")).toBe("NY");
    expect(stateFromText("Austin, TX")).toBe("TX");
    expect(stateFromText(null)).toBeNull();
  });
});
