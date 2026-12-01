import { describe, expect, it } from "vitest";
import { parsePass, publicPass, refundDaysLeft } from "@/lib/pass";
import { isAdminEmail } from "./admin";
import { acceptableFile } from "./upload";
import { frontendThirdParties } from "./thirdParties";
import { sortedTimeline } from "./briefNotes";

describe("pass info", () => {
  const raw = {
    active: true, expiresAt: "2027-03-01T00:00:00Z", endsAt: "2027-03-01T00:00:00Z", passId: "p1", status: "active",
    source: "stripe", refundEligible: true, refundWindowEndsAt: "2026-12-15T00:00:00Z", paymentIntentId: "pi_1", amountCents: 5900,
  };
  it("never gives the browser the payment intent", () => {
    const pass = parsePass(raw);
    expect(pass.paymentIntentId).toBe("pi_1");
    expect(publicPass(pass)).not.toHaveProperty("paymentIntentId");
    expect(parsePass(null).status).toBe("none");
  });
  it("counts refund days left", () => {
    expect(refundDaysLeft(parsePass(raw), new Date("2026-12-10T00:00:00Z"))).toBe(5);
    expect(refundDaysLeft(parsePass(raw), new Date("2026-12-16T00:00:00Z"))).toBeNull();
  });
});

describe("admin allowlist", () => {
  it("matches emails case-insensitively and denies when empty", () => {
    expect(isAdminEmail("Founder@Example.com", "founder@example.com, other@example.com")).toBe(true);
    expect(isAdminEmail("someone@example.com", "founder@example.com")).toBe(false);
    expect(isAdminEmail("founder@example.com", "")).toBe(false);
  });
});

describe("upload checks", () => {
  const file = (name: string, type: string, size: number) => ({ name, type, size }) as File;
  it("accepts PDF and Word files within the size limit", () => {
    expect(acceptableFile(file("a.pdf", "application/pdf", 1000), 10_000)).toBeNull();
    expect(acceptableFile(file("a.docx", "", 1000), 10_000)).toBeNull();
    expect(acceptableFile(file("a.doc", "application/msword", 1000), 10_000)).toMatch(/PDF/);
    expect(acceptableFile(file("a.pdf", "application/pdf", 20_000), 10_000)).toMatch(/up to/);
    expect(acceptableFile(file("a.pdf", "application/pdf", 0), 10_000)).toMatch(/empty/);
  });
});

describe("third parties", () => {
  it("lists only configured services", () => {
    const names = frontendThirdParties({ STRIPE_SECRET_KEY: "sk", TURNSTILE_SECRET_KEY: "t" }).map((p) => p.name);
    expect(names).toEqual(["Vercel", "Stripe", "Cloudflare (Turnstile)"]);
    for (const p of frontendThirdParties({ STRIPE_SECRET_KEY: "x", RESEND_API_KEY: "x", GOOGLE_CLIENT_ID: "x", NEXT_PUBLIC_POSTHOG_KEY: "x" })) {
      expect(p.contact).toMatch(/^https:\/\//);
      expect(p.purpose && p.dataShared).toBeTruthy();
    }
  });
});

describe("brief timeline", () => {
  it("sorts by date with undated events last", () => {
    const sorted = sortedTimeline([{ id: "a", date: "", text: "x" }, { id: "b", date: "2026-11-02", text: "y" }, { id: "c", date: "2026-10-01", text: "z" }]);
    expect(sorted.map((e) => e.id)).toEqual(["c", "b", "a"]);
  });
});
