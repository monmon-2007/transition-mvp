import { describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import { claimEvent, handlePassEvent, isFullRefund, passGrantFromSession, type Deps } from "./handlers";

const USER = "11111111-2222-3333-4444-555555555555";

function session(overrides: Partial<Stripe.Checkout.Session> = {}): Stripe.Checkout.Session {
  return {
    id: "cs_test_1",
    mode: "payment",
    payment_status: "paid",
    metadata: { userId: USER, product: "pass", days: "90" },
    client_reference_id: USER,
    payment_intent: "pi_123",
    amount_total: 5900,
    currency: "usd",
    ...overrides,
  } as Stripe.Checkout.Session;
}

function deps(routes: Record<string, (init?: RequestInit) => Response>) {
  const calls: { path: string; body: unknown }[] = [];
  const d: Deps = {
    backend: vi.fn(async (path: string, init?: RequestInit) => {
      calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null });
      const key = Object.keys(routes).find((k) => path.startsWith(k));
      return key ? routes[key](init) : new Response(null, { status: 404 });
    }),
    retrieveCharge: vi.fn(async () => ({ refunded: true, amount: 5900, amount_refunded: 5900 }) as Stripe.Charge),
    sendEmail: vi.fn(async () => true),
    founderEmail: () => "founder@example.com",
  };
  return { d, calls };
}

const ok = (body: unknown) => () => new Response(JSON.stringify(body), { status: 200 });
const event = (type: string, object: unknown) => ({ id: "evt_1", type, data: { object } }) as unknown as Stripe.Event;

describe("checkout grants", () => {
  it("builds the grant from a paid pass session", () => {
    expect(passGrantFromSession(session())).toEqual({
      userId: USER,
      body: { source: "stripe", days: 90, checkoutSessionId: "cs_test_1", paymentIntentId: "pi_123", amountCents: 5900, currency: "usd" },
    });
    expect(passGrantFromSession(session({ payment_status: "unpaid" }))).toBeNull();
    expect(passGrantFromSession(session({ metadata: { userId: "evil", product: "pass", days: "90" }, client_reference_id: null }))).toBeNull();
    expect(passGrantFromSession(session({ mode: "subscription" }))).toBeNull();
  });

  it("grants the pass when a promotion code makes it free", () => {
    const free = session({ payment_status: "no_payment_required", amount_total: 0, payment_intent: null });
    expect(passGrantFromSession(free)).toEqual({
      userId: USER,
      body: { source: "stripe", days: 90, checkoutSessionId: "cs_test_1", amountCents: 0, currency: "usd" },
    });
    // Money still owed, whatever the status says: no pass.
    expect(passGrantFromSession(session({ payment_status: "no_payment_required", amount_total: 5900 }))).toBeNull();
    expect(passGrantFromSession(session({ payment_status: "unpaid", amount_total: 0 }))).toBeNull();
  });

  it("posts the grant to the backend", async () => {
    const { d, calls } = deps({ [`/api/users/${USER}/pass`]: ok({ active: true }) });
    expect(await handlePassEvent(d, event("checkout.session.completed", session()))).toBe(true);
    expect(calls[0].path).toBe(`/api/users/${USER}/pass`);
    expect(calls[0].body).toMatchObject({ checkoutSessionId: "cs_test_1", paymentIntentId: "pi_123" });
  });

  it("asks Stripe to retry when the backend fails", async () => {
    const { d } = deps({ [`/api/users/${USER}/pass`]: () => new Response("boom", { status: 500 }) });
    await expect(handlePassEvent(d, event("checkout.session.completed", session()))).rejects.toThrow();
  });
});

describe("refunds and disputes", () => {
  it("revokes on a full refund only", async () => {
    expect(isFullRefund({ refunded: true, amount: 5900, amount_refunded: 5900 })).toBe(true);
    expect(isFullRefund({ refunded: false, amount: 5900, amount_refunded: 1000 })).toBe(false);

    const { d, calls } = deps({
      "/api/passes/by-payment-intent/pi_123": ok({ userId: USER, passId: "p" }),
      [`/api/users/${USER}/pass/revoke`]: ok({ active: false }),
    });
    await handlePassEvent(d, event("charge.refunded", { payment_intent: "pi_123", refunded: true, amount: 5900, amount_refunded: 5900 }));
    expect(calls.map((c) => c.path)).toContain(`/api/users/${USER}/pass/revoke`);
    expect(calls.find((c) => c.path.endsWith("/revoke"))?.body).toEqual({ status: "refunded", paymentIntentId: "pi_123" });

    const partial = deps({ "/api/passes/by-payment-intent/pi_123": ok({ userId: USER }) });
    await handlePassEvent(partial.d, event("charge.refunded", { payment_intent: "pi_123", refunded: false, amount: 5900, amount_refunded: 500 }));
    expect(partial.calls).toHaveLength(0);
  });

  it("ignores refunds of payments that weren't passes", async () => {
    const { d, calls } = deps({});
    await handlePassEvent(d, event("refund.created", { id: "re_1", status: "succeeded", payment_intent: "pi_other", charge: "ch_1" }));
    expect(calls.map((c) => c.path)).toEqual(["/api/passes/by-payment-intent/pi_other"]);
  });

  it("revokes a disputed pass and emails the founder the usage facts", async () => {
    const { d, calls } = deps({
      "/api/passes/by-payment-intent/pi_123": ok({ userId: USER }),
      [`/api/users/${USER}/pass/revoke`]: ok({}),
      "/api/previews/evidence": ok({ previews: [{ uploadedAt: "2026-12-01T10:00:00Z" }] }),
    });
    await handlePassEvent(d, event("charge.dispute.created", { id: "dp_1", payment_intent: "pi_123", amount: 5900, currency: "usd", reason: "fraudulent" }));
    expect(calls.find((c) => c.path.endsWith("/revoke"))?.body).toEqual({ status: "disputed", paymentIntentId: "pi_123" });
    expect(d.sendEmail).toHaveBeenCalledWith("founder@example.com", expect.stringContaining("dp_1"), expect.any(Array));
  });

  it("tells the user and the founder when a refund fails", async () => {
    const { d } = deps({
      "/api/passes/by-payment-intent/pi_123": ok({ userId: USER }),
      [`/api/passes/contact/${USER}`]: ok({ email: "buyer@example.com" }),
    });
    await handlePassEvent(d, event("refund.failed", { id: "re_1", payment_intent: "pi_123", failure_reason: "expired_or_canceled_card" }));
    expect(d.sendEmail).toHaveBeenCalledWith("buyer@example.com", expect.any(String), expect.any(Array));
    expect(d.sendEmail).toHaveBeenCalledWith("founder@example.com", expect.any(String), expect.any(Array));
  });
});

describe("event idempotency", () => {
  it("skips duplicates and backs off while another delivery is in progress", async () => {
    const dup = deps({ "/api/stripe-events/evt_1/claim": ok({ claim: "DUPLICATE" }) });
    expect(await claimEvent(dup.d.backend, { id: "evt_1", type: "refund.created" })).toBe("skip");
    const busy = deps({ "/api/stripe-events/evt_1/claim": () => new Response("{}", { status: 409 }) });
    expect(await claimEvent(busy.d.backend, { id: "evt_1", type: "refund.created" })).toBe("busy");
    const fresh = deps({ "/api/stripe-events/evt_1/claim": ok({ claim: "NEW" }) });
    expect(await claimEvent(fresh.d.backend, { id: "evt_1", type: "refund.created" })).toBe("handle");
  });
});
