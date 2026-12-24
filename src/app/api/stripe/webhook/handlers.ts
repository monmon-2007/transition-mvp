/**
 * Stripe webhook logic for the Transition Pass, separated from the route so it can be tested
 * with fakes. Every event is claimed in the backend's stripe_event table first (idempotency),
 * handled, then marked processed; handlers are also idempotent on their own.
 *
 * checkout.session.completed / async_payment_succeeded → grant the pass (backend /pass)
 * refund.created, charge.refunded (full refunds) → revoke as refunded; raw agreement deleted within 7 days
 * refund.failed → email the user and the founder
 * charge.dispute.created → revoke as disputed and email the founder the usage facts for evidence
 */
import type Stripe from "stripe";
import { parseUserId } from "@/lib/validateId";
import { stripeId } from "@/lib/stripe";

export type Backend = (path: string, init?: RequestInit & { headers?: Record<string, string> }) => Promise<Response>;

export type Deps = {
  backend: Backend;
  /** Retrieves a charge (for refunds that don't carry it expanded). */
  retrieveCharge: (id: string) => Promise<Stripe.Charge>;
  sendEmail: (to: string, subject: string, paragraphs: string[]) => Promise<boolean>;
  founderEmail: () => string | null;
};

export class RetryableError extends Error {}

const post = (body: unknown) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** Nothing left to pay: Stripe collected the money, or a promotion code took the total to $0. */
function isSettled(session: Stripe.Checkout.Session): boolean {
  return session.payment_status === "paid" || (session.payment_status === "no_payment_required" && session.amount_total === 0);
}

/** The grant request for a settled pass checkout, or null when the session isn't one. */
export function passGrantFromSession(session: Stripe.Checkout.Session) {
  if (session.mode !== "payment" || session.metadata?.product !== "pass" || !isSettled(session)) return null;
  const userId = parseUserId(session.metadata?.userId ?? session.client_reference_id ?? undefined);
  const days = Number(session.metadata?.days);
  if (!userId || !Number.isInteger(days) || days < 1) return null;
  const paymentIntentId = stripeId(session.payment_intent, "pi_");
  return {
    userId,
    body: {
      source: "stripe",
      days,
      checkoutSessionId: session.id,
      ...(paymentIntentId ? { paymentIntentId } : {}),
      ...(typeof session.amount_total === "number" ? { amountCents: session.amount_total } : {}),
      ...(session.currency ? { currency: session.currency } : {}),
    },
  };
}

/** True when the charge has been refunded in full (partial goodwill refunds keep the pass). */
export function isFullRefund(charge: Pick<Stripe.Charge, "refunded" | "amount" | "amount_refunded">): boolean {
  return charge.refunded === true || (charge.amount > 0 && charge.amount_refunded >= charge.amount);
}

async function userForPaymentIntent(deps: Deps, paymentIntentId: string): Promise<string | null> {
  const res = await deps.backend(`/api/passes/by-payment-intent/${paymentIntentId}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new RetryableError(`lookup failed (${res.status})`);
  const data = (await res.json()) as { userId?: string };
  return parseUserId(data.userId);
}

async function revoke(deps: Deps, userId: string, status: "refunded" | "disputed", paymentIntentId: string) {
  const res = await deps.backend(`/api/users/${userId}/pass/revoke`, post({ status, paymentIntentId }));
  if (!res.ok) throw new RetryableError(`revoke failed (${res.status})`);
}

async function userEmail(deps: Deps, userId: string): Promise<string | null> {
  try {
    const res = await deps.backend(`/api/passes/contact/${userId}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { email?: string };
    return data.email ?? null;
  } catch {
    return null;
  }
}

export async function grantPass(deps: Deps, session: Stripe.Checkout.Session) {
  const grant = passGrantFromSession(session);
  if (!grant) {
    if (session.mode === "payment" && session.metadata?.product === "pass" && isSettled(session)) {
      console.error("Stripe webhook: invalid pass metadata on", session.id); // not retryable
    }
    return;
  }
  const res = await deps.backend(`/api/users/${grant.userId}/pass`, post(grant.body));
  if (!res.ok) throw new RetryableError(`pass grant failed (${res.status})`);
}

export async function handleRefund(deps: Deps, paymentIntentId: string | null, charge: Pick<Stripe.Charge, "refunded" | "amount" | "amount_refunded"> | null) {
  if (!paymentIntentId) return;
  if (charge && !isFullRefund(charge)) return;
  const userId = await userForPaymentIntent(deps, paymentIntentId);
  if (!userId) return; // not a pass payment
  await revoke(deps, userId, "refunded", paymentIntentId);
}

export async function handleRefundFailed(deps: Deps, refund: Stripe.Refund) {
  const paymentIntentId = stripeId(refund.payment_intent, "pi_");
  const userId = paymentIntentId ? await userForPaymentIntent(deps, paymentIntentId) : null;
  const email = userId ? await userEmail(deps, userId) : null;
  const founder = deps.founderEmail();
  if (email) {
    await deps.sendEmail(email, "Your NovaPivots refund didn't go through", [
      "Your bank or card issuer didn't accept the refund for your Transition Pass. Nothing else is needed from you right now: we've been notified and will contact you to send the money another way.",
      "If you have questions, reply to this email.",
    ]);
  }
  if (founder) {
    await deps.sendEmail(founder, "Refund failed: action needed", [
      `Stripe refund ${refund.id} failed (reason: ${refund.failure_reason ?? "not given"}).`,
      `PaymentIntent: ${paymentIntentId ?? "unknown"}. User: ${userId ?? "not a pass payment"}.`,
      "The pass was already revoked when the refund was created. Refund by another method or re-grant the pass.",
    ]);
  }
}

export async function handleDispute(deps: Deps, dispute: Stripe.Dispute) {
  const paymentIntentId = stripeId(dispute.payment_intent, "pi_");
  if (!paymentIntentId) return;
  const userId = await userForPaymentIntent(deps, paymentIntentId);
  if (!userId) return;
  await revoke(deps, userId, "disputed", paymentIntentId);
  let evidence = "unavailable";
  try {
    const res = await deps.backend(`/api/previews/evidence?userId=${userId}`);
    if (res.ok) evidence = JSON.stringify(await res.json());
  } catch {
    // evidence stays "unavailable"
  }
  const founder = deps.founderEmail();
  if (founder) {
    await deps.sendEmail(founder, `Payment dispute ${dispute.id}: respond in Stripe`, [
      `Dispute ${dispute.id} for ${(dispute.amount / 100).toFixed(2)} ${dispute.currency.toUpperCase()}, reason: ${dispute.reason}. The pass was revoked.`,
      `PaymentIntent ${paymentIntentId}, user ${userId}.`,
      `Usage facts for evidence (uploads, extraction and first view, consent versions): ${evidence}`,
      "Respond with evidence in the Stripe dashboard before the deadline it shows.",
    ]);
  }
}

/** Dispatches one verified event. Throws RetryableError (→ 500) when Stripe should retry. */
export async function handlePassEvent(deps: Deps, event: Stripe.Event): Promise<boolean> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "payment") return false;
      await grantPass(deps, session);
      return true;
    }
    case "refund.created": {
      const refund = event.data.object as Stripe.Refund;
      if (refund.status === "failed" || refund.status === "canceled") return true;
      const chargeId = stripeId(refund.charge, "ch_");
      const charge = chargeId ? await deps.retrieveCharge(chargeId) : null;
      await handleRefund(deps, stripeId(refund.payment_intent, "pi_"), charge);
      return true;
    }
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      await handleRefund(deps, stripeId(charge.payment_intent, "pi_"), charge);
      return true;
    }
    case "refund.failed": {
      await handleRefundFailed(deps, event.data.object as Stripe.Refund);
      return true;
    }
    case "refund.updated":
      return true; // status changes are covered by refund.failed and charge.refunded
    case "charge.dispute.created": {
      await handleDispute(deps, event.data.object as Stripe.Dispute);
      return true;
    }
    default:
      return false;
  }
}

/** Claims an event in the backend. "skip" means already processed (acknowledge), "busy" means retry later. */
export async function claimEvent(backend: Backend, event: Pick<Stripe.Event, "id" | "type">): Promise<"handle" | "skip" | "busy"> {
  const res = await backend(`/api/stripe-events/${event.id}/claim`, post({ type: event.type }));
  if (res.status === 409) return "busy";
  if (!res.ok) throw new RetryableError(`claim failed (${res.status})`);
  const data = (await res.json()) as { claim?: string };
  return data.claim === "DUPLICATE" ? "skip" : "handle";
}

export async function completeEvent(backend: Backend, eventId: string, succeeded: boolean, error?: string) {
  try {
    await backend(`/api/stripe-events/${eventId}/complete`, post({ succeeded, error: error ?? null }));
  } catch {
    // A missing completion is retried as a stale claim later.
  }
}
