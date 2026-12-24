import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@/app/api/auth/[...nextauth]/route", () => ({ authOptions: {} }));
vi.mock("@/lib/backendClient", () => ({ backendFetch: vi.fn() }));

import { verifyTurnstile } from "./server";

const TOKEN = "visitor-token-0123456789";
const SECRET = "test-secret-value";

const cloudflareSays = (body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));

describe("verifyTurnstile", () => {
  let log: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", SECRET);
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
    log = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("accepts a visitor Cloudflare accepts", async () => {
    cloudflareSays({ success: true });
    expect(await verifyTurnstile(TOKEN, null)).toEqual({ ok: true });
    expect(log).not.toHaveBeenCalled();
  });

  it("asks the visitor to try again when their check expired", async () => {
    cloudflareSays({ success: false, "error-codes": ["timeout-or-duplicate"] });
    expect(await verifyTurnstile(TOKEN, null)).toEqual({ ok: false, code: "TURNSTILE_FAILED" });
  });

  it("treats a wrong secret as our setup problem, not the visitor's", async () => {
    cloudflareSays({ success: false, "error-codes": ["invalid-input-secret"] });
    expect(await verifyTurnstile(TOKEN, null)).toEqual({ ok: false, code: "TURNSTILE_NOT_CONFIGURED" });
  });

  it("logs Cloudflare's reason without the token or the secret", async () => {
    cloudflareSays({ success: false, "error-codes": ["invalid-input-secret"] });
    await verifyTurnstile(TOKEN, null);
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("invalid-input-secret");
    expect(logged).not.toContain(TOKEN);
    expect(logged).not.toContain(SECRET);
  });
});
