import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.fn();
vi.mock("@/lib/backendClient", () => ({ backendFetch: (...args: unknown[]) => backendFetch(...args) }));

import { POST } from "./route";
import { signSvix, verifySvix } from "./svix";

const SECRET = `whsec_${Buffer.from("0123456789abcdef0123456789abcdef").toString("base64")}`;
const BODY = JSON.stringify({ type: "email.bounced", data: { email_id: "re_1", to: ["jo@example.com"], bounce: { type: "Permanent" } } });

function signed(body = BODY, ts = Math.floor(Date.now() / 1000), secret = SECRET): Request {
  const id = "msg_123";
  return new Request("https://novapivots.com/api/webhooks/resend", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "svix-id": id,
      "svix-timestamp": String(ts),
      "svix-signature": `v1,${signSvix(secret, id, String(ts), body)}`,
    },
    body,
  });
}

describe("verifySvix", () => {
  const now = 1_800_000_000_000;
  const ts = String(now / 1000);
  it("accepts Resend's signature scheme and rejects changes", () => {
    const sig = `v1,${signSvix(SECRET, "msg_1", ts, BODY)}`;
    expect(verifySvix(SECRET, { id: "msg_1", timestamp: ts, signature: sig }, BODY, now)).toBe(true);
    expect(verifySvix(SECRET, { id: "msg_1", timestamp: ts, signature: `v1,abc ${sig}` }, BODY, now)).toBe(true);
    expect(verifySvix(SECRET, { id: "msg_1", timestamp: ts, signature: sig }, `${BODY} `, now)).toBe(false);
    expect(verifySvix(SECRET, { id: "msg_2", timestamp: ts, signature: sig }, BODY, now)).toBe(false);
    expect(verifySvix(undefined, { id: "msg_1", timestamp: ts, signature: sig }, BODY, now)).toBe(false);
  });
  it("rejects replays older than five minutes", () => {
    const old = String(now / 1000 - 301);
    const sig = `v1,${signSvix(SECRET, "msg_1", old, BODY)}`;
    expect(verifySvix(SECRET, { id: "msg_1", timestamp: old, signature: sig }, BODY, now)).toBe(false);
  });
});

describe("POST /api/webhooks/resend", () => {
  beforeEach(() => {
    backendFetch.mockReset();
    process.env.RESEND_WEBHOOK_SECRET = SECRET;
  });
  afterEach(() => {
    delete process.env.RESEND_WEBHOOK_SECRET;
  });

  it("fails closed without a secret", async () => {
    delete process.env.RESEND_WEBHOOK_SECRET;
    const res = await POST(signed());
    expect(res.status).toBe(503);
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("rejects a bad signature without calling the backend", async () => {
    const res = await POST(signed(BODY, Math.floor(Date.now() / 1000), `whsec_${Buffer.from("another-secret-another-secret!!").toString("base64")}`));
    expect(res.status).toBe(401);
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("forwards the raw event and signature headers", async () => {
    backendFetch.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const res = await POST(signed());
    expect(res.status).toBe(200);
    const [path, init] = backendFetch.mock.calls[0];
    expect(path).toBe("/api/webhooks/resend");
    expect(init.body).toBe(BODY);
    expect(init.headers["svix-id"]).toBe("msg_123");
  });

  it("asks Resend to retry when the backend is down", async () => {
    backendFetch.mockResolvedValue(new Response("", { status: 500 }));
    expect((await POST(signed())).status).toBe(503);
    backendFetch.mockRejectedValue(new Error("ECONNREFUSED"));
    expect((await POST(signed())).status).toBe(503);
  });
});
