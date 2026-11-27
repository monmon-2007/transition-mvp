import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { backendFetch } from "@/lib/backendClient";
import { parseUserId } from "@/lib/validateId";
import type Stripe from "stripe";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

/**
 * Write the subscription to the backend. Throws on failure so the handler
 * returns 500 and Stripe retries the event instead of silently losing it.
 */
async function putSubscription(rawUserId: string | undefined, body: Record<string, string>) {
  const userId = parseUserId(rawUserId);
  if (!userId) {
    // Not retryable: the metadata will never become valid.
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

/**
 * Grant a Transition Pass for a paid one-time checkout. Idempotent: the backend ignores a
 * checkout session it has already applied, so Stripe retries can't extend a pass twice.
 */
async function grantPass(session: Stripe.Checkout.Session) {
  const userId = parseUserId(session.metadata?.userId);
  const days = Number(session.metadata?.days);
  if (!userId || !Number.isInteger(days) || days < 1) {
    console.error("Stripe webhook: invalid pass metadata on", session.id);
    return; // not retryable
  }
  const res = await backendFetch(`/api/users/${userId}/pass`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ days, checkoutSessionId: session.id }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Backend pass grant failed (${res.status}): ${text.slice(0, 200)}`);
  }
}

function idOf(value: string | { id: string } | null | undefined): string | undefined {
  if (!value) return undefined;
  return typeof value === "string" ? value : value.id;
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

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

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        // One-time Transition Pass: grant only once the money has actually arrived.
        if (session.mode === "payment") {
          if (session.metadata?.product === "pass" && session.payment_status === "paid") {
            await grantPass(session);
          }
          break;
        }
        if (event.type !== "checkout.session.completed") break;
        const userId = session.metadata?.userId;
        const plan = session.metadata?.plan;
        if (userId && plan) {
          const subscriptionId = idOf(session.subscription as any);
          // Use the real Stripe status (e.g. "trialing" for trial plans).
          let status = "active";
          if (subscriptionId) {
            const sub = await stripe.subscriptions.retrieve(subscriptionId);
            status = sub.status;
          }
          await putSubscription(userId, {
            stripeCustomerId: idOf(session.customer as any) ?? "",
            stripeSubscriptionId: subscriptionId ?? "",
            plan,
            status,
          });
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;
        if (userId) {
          const plan = subscription.metadata?.plan || "pro";
          await putSubscription(userId, {
            stripeCustomerId: idOf(subscription.customer as any) ?? "",
            stripeSubscriptionId: subscription.id,
            plan,
            // Pass Stripe's status through; access is granted only for active/trialing.
            status: subscription.status,
          });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;
        if (userId) {
          await putSubscription(userId, {
            plan: "free",
            status: "canceled",
          });
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        // In newer Stripe versions, subscription is accessed via parent.subscription_details
        const subscriptionId =
          idOf((invoice as any).subscription) ||
          idOf(invoice.parent?.subscription_details?.subscription as any);
        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const userId = subscription.metadata?.userId;
          if (userId) {
            await putSubscription(userId, { status: "past_due" });
          }
        }
        break;
      }
    }
  } catch (err) {
    console.error("Webhook handler error:", err);
    // 500 so Stripe retries the event; handlers are idempotent PUTs.
    return NextResponse.json({ error: "Webhook handling failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
