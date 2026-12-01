import { NextRequest, NextResponse } from "next/server";
import { getStripe, getPassPriceId, isStripeConfigured } from "@/lib/stripe";
import { isEntitledStatus } from "@/lib/subscriptionTiers";
import { backendFetch } from "@/lib/backendClient";
import { fetchPass } from "@/lib/pass";
import { CHECKOUT_SUBMIT_NOTE, PASS_DAYS } from "@/lib/pricing";
import { sessionUser, uuidParam } from "@/lib/severance/server";

/**
 * Starts Stripe-hosted Checkout for the one-time Transition Pass (report edges 4 and 7):
 * mode "payment" (nothing renews), one PASS_PRICE_ID line item, client_reference_id = user id,
 * metadata carrying the preview the buyer came from, the account's verified email, a Customer
 * always created (so "delete everything" can later redact it in Stripe) and the approved line
 * next to Stripe's pay button. Monthly plans are no longer sold.
 */
export async function POST(req: NextRequest) {
  const user = await sessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { plan?: string; previewId?: string };
  if (body.plan === "pro" || body.plan === "pro_plus") {
    return NextResponse.json(
      { error: "Monthly plans are no longer offered. The Transition Pass is a one-time payment." },
      { status: 410 },
    );
  }
  if (body.plan !== undefined && body.plan !== "pass") {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }
  const previewId = uuidParam(body.previewId);

  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Checkout isn't available right now.", code: "CHECKOUT_DISABLED" }, { status: 503 });
  }
  const appUrl = (process.env.APP_URL || process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  if (!appUrl) {
    return NextResponse.json({ error: "Checkout isn't available right now.", code: "CHECKOUT_DISABLED" }, { status: 503 });
  }

  // Don't sell access the buyer already has.
  const pass = await fetchPass(user.id);
  if (pass.active) {
    return NextResponse.json({ error: "You already have an active Transition Pass.", code: "PASS_ACTIVE" }, { status: 409 });
  }
  let customerId: string | undefined;
  try {
    const res = await backendFetch(`/api/users/${user.id}/subscription`);
    if (res.ok) {
      const data = await res.json();
      if ((data.plan === "pro" || data.plan === "pro_plus") && isEntitledStatus(data.status)) {
        return NextResponse.json(
          { error: "Your subscription already includes everything in the Transition Pass.", code: "SUBSCRIBED" },
          { status: 409 },
        );
      }
      customerId = typeof data.stripeCustomerId === "string" && data.stripeCustomerId.startsWith("cus_") ? data.stripeCustomerId : undefined;
    } else if (res.status !== 404) {
      return NextResponse.json({ error: "Could not check your account. Please try again." }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Could not check your account. Please try again." }, { status: 502 });
  }

  const metadata: Record<string, string> = { userId: user.id, product: "pass", days: String(PASS_DAYS) };
  if (previewId) metadata.previewId = previewId;
  const cancelPath = previewId ? `/agreement/${previewId}?checkout=cancelled` : "/pricing?checkout=cancelled";

  try {
    const checkoutSession = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: getPassPriceId(), quantity: 1 }],
      client_reference_id: user.id,
      ...(customerId
        ? { customer: customerId }
        : { customer_email: user.email ?? undefined, customer_creation: "always" as const }),
      metadata,
      payment_intent_data: { metadata },
      custom_text: { submit: { message: CHECKOUT_SUBMIT_NOTE } },
      success_url: `${appUrl}/pricing/success?session_id={CHECKOUT_SESSION_ID}${previewId ? `&preview=${previewId}` : ""}`,
      cancel_url: `${appUrl}${cancelPath}`,
      allow_promotion_codes: true,
    });
    return NextResponse.json({ url: checkoutSession.url });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json({ error: "Couldn't start checkout. Please try again." }, { status: 502 });
  }
}
