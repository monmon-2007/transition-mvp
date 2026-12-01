import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { backendFetch } from "@/lib/backendClient";
import { parseUserId } from "@/lib/validateId";
import { founderEmail, sendPlainEmail } from "@/lib/severance/mail";
import { claimEvent, completeEvent, handlePassEvent, type Deps } from "./handlers";

/**
 * Stripe webhook. Verifies the signature, claims the event id in the backend (idempotency:
 * a redelivered event is acknowledged without being handled twice), handles it and marks it
 * processed. Returns 500 on failures Stripe should retry.
 *
 * Configure in Stripe: checkout.session.completed, checkout.session.async_payment_succeeded,
 * refund.created, refund.updated, refund.failed, charge.refunded, charge.dispute.created, and
 * (for legacy monthly plans) customer.subscription.* and invoice.payment_failed.
 */

/** Write the legacy monthly subscription to the backend. Throws on failure so Stripe retries. */
async function putSubscription(rawUserId: string | undefined, body: Record<string, string>) {
  const userId = parseUserId(rawUserId);
  if (!userId) {
    console.error("Stripe webhook: missing or invalid userId in metadata:", rawUserId);
    return;
  }
  const res = await backendFetch(`/api/users/${userId}/subscription`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Backend subscription update failed (${res.status}): ${text.slice(0, 200)}`);
  }
}

function idOf(value: string | { id: string } | null | undefined): string | undefined {
  if (!value) return undefined;
  return typeof value === "string" ? value : value.id;
}

async function handleSubscriptionEvent(stripe: Stripe, event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription") return;
      const userId = session.metadata?.userId;
      const plan = session.metadata?.plan;
      if (userId && plan) {
        const subscriptionId = idOf(session.subscription as never);
        let status = "active";
        if (subscriptionId) status = (await stripe.subscriptions.retrieve(subscriptionId)).status;
        await putSubscription(userId, {
          stripeCustomerId: idOf(session.customer as never) ?? "",
          stripeSubscriptionId: subscriptionId ?? "",
          plan,
          status,
        });
      }
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      if (subscription.metadata?.userId) {
        await putSubscription(subscription.metadata.userId, {
          stripeCustomerId: idOf(subscription.customer as never) ?? "",
          stripeSubscriptionId: subscription.id,
          plan: subscription.metadata?.plan || "pro",
          status: subscription.status,
        });
      }
      return;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      if (subscription.metadata?.userId) await putSubscription(subscription.metadata.userId, { plan: "free", status: "canceled" });
      return;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId =
        idOf((invoice as unknown as { subscription?: string }).subscription) ||
        idOf(invoice.parent?.subscription_details?.subscription as never);
      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        if (subscription.metadata?.userId) await putSubscription(subscription.metadata.userId, { status: "past_due" });
      }
      return;
    }
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Missing signature or webhook secret" }, { status: 400 });
  }

  let stripe: Stripe;
  try {
    stripe = getStripe();
  } catch (err) {
    console.error("Stripe webhook: Stripe is not configured:", err);
    return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const backend = (path: string, init?: RequestInit & { headers?: Record<string, string> }) => backendFetch(path, init);
  let claim: "handle" | "skip" | "busy";
  try {
    claim = await claimEvent(backend, event);
  } catch (err) {
    console.error("Webhook claim failed:", err);
    return NextResponse.json({ error: "Webhook handling failed" }, { status: 500 });
  }
  if (claim === "skip") return NextResponse.json({ received: true, duplicate: true });
  if (claim === "busy") return NextResponse.json({ error: "Event is being handled" }, { status: 409 });

  const deps: Deps = {
    backend,
    retrieveCharge: (id) => stripe.charges.retrieve(id),
    sendEmail: sendPlainEmail,
    founderEmail,
  };
  try {
    const handled = await handlePassEvent(deps, event);
    if (!handled) await handleSubscriptionEvent(stripe, event);
    await completeEvent(backend, event.id, true);
  } catch (err) {
    console.error("Webhook handler error:", err);
    await completeEvent(backend, event.id, false, err instanceof Error ? err.message : String(err));
    // 500 so Stripe retries; handlers are idempotent.
    return NextResponse.json({ error: "Webhook handling failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
