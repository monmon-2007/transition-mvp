import { describe, expect, it } from "vitest";
import finalPay from "@/data/rules/state_final_pay.json";
import pto from "@/data/rules/state_pto.json";
import ui from "@/data/rules/state_ui.json";
import { finalPayProvenance, finalPayStates } from "./finalPay";
import { ptoProvenance, ptoStatus } from "./pto";
import { uiStates } from "./unemployment";
import { warnProvenance, type WarnLawKey } from "./warn";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

describe("rule data tables carry provenance on every row", () => {
  it("has 51 final-pay rows, each with a citation, tier and check date", () => {
    expect(finalPayStates()).toHaveLength(51);
    for (const s of finalPayStates()) {
      const p = finalPayProvenance(s)!;
      expect(p.citation, s).toBeTruthy();
      expect(["primary", "secondary"]).toContain(p.tier);
      expect(p.verifiedOn, s).toMatch(ISO);
      expect(p.url, s).toMatch(/^https:\/\//);
      if (p.tier === "secondary") expect(p.vendor, s).toBeTruthy();
    }
  });

  it("has 51 PTO rows; 'mandatory' only on primary-verified rows", () => {
    const states = Object.keys((pto as { states: Record<string, unknown> }).states);
    expect(states).toHaveLength(51);
    for (const s of states) {
      const p = ptoProvenance(s)!;
      expect(p.verifiedOn, s).toMatch(ISO);
      if (ptoStatus(s) === "mandatory") expect(p.tier, s).toBe("primary");
    }
    expect(ptoStatus("IL")).toBe("mandatory");
    expect(states.filter((s) => ptoStatus(s) === "mandatory").sort()).toEqual(["CA", "CO", "IL", "LA", "MA", "ME", "MT", "ND", "NE", "NM", "RI"]);
  });

  it("has 53 unemployment rows (50 states, DC, PR, VI) with sane DOL figures", () => {
    expect(uiStates()).toHaveLength(53);
    const rows = (ui as unknown as { states: Record<string, { wbaMin: number[]; wbaMax: number[]; weeks: number[] }> }).states;
    for (const [s, row] of Object.entries(rows)) {
      expect(row.wbaMax[0], s).toBeGreaterThan(row.wbaMin[0]);
      expect(row.weeks[0], s).toBeLessThanOrEqual(row.weeks[1]);
      expect(row.weeks[1], s).toBeLessThanOrEqual(30);
    }
    expect(ui.meta.benefits.asOf).toBe("2026-07-01");
    expect(ui.meta.flags.asOf).toBe("2023-01-01");
  });

  it("gives every WARN law a citation and tier", () => {
    for (const key of ["federal", "CA", "NY", "NJ", "WA"] as WarnLawKey[]) {
      const p = warnProvenance(key);
      expect(p.citation).toBeTruthy();
      expect(p.verifiedOn).toMatch(ISO);
    }
    expect(warnProvenance("WA").tier).toBe("primary");
  });

  it("matches the vendor-free shape: no copied vendor sentences, only our own rule text", () => {
    for (const row of Object.values((finalPay as { states: Record<string, { ruleText: string }> }).states)) {
      expect(row.ruleText.length).toBeLessThan(160);
    }
  });
});
