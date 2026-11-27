import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getStripe, getPassPriceId } from "@/lib/stripe";
import { isEntitledStatus } from "@/lib/subscriptionTiers";
import { backendFetch } from "@/lib/backendClient";
import { fetchPass } from "@/lib/pass";
import { PASS_DAYS } from "@/lib/pricing";

/**
 * Starts Stripe Checkout for the one-time Transition Pass (mode "payment": no
 * subscription, nothing renews). Monthly plans are no longer sold; existing monthly
 * subscribers keep theirs and manage it in the billing portal.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions as any) as any;
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { plan } = await req.json().catch(() => ({}));
  if (plan === "pro" || plan === "pro_plus") {
    return NextResponse.json(
      { error: "Monthly plans are no longer offered. The Transition Pass is a one-time payment." },
      { status: 410 }
    );
  }
  if (plan !== "pass") {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  let priceId: string;
  try {
    priceId = getPassPriceId();
  } catch {
    return NextResponse.json({ error: "Checkout isn't available right now." }, { status: 503 });
  }

  // Look up the Stripe customer, and stop people paying for access they already have.
  let customerId: string | undefined;
  try {
    const res = await backendFetch(`/api/users/${userId}/subscription`);
    if (res.ok) {
      const data = await res.json();
      if ((data.plan === "pro" || data.plan === "pro_plus") && isEntitledStatus(data.status)) {
        return NextResponse.json(
          { error: "Your subscription already includes everything in the Transition Pass." },
          { status: 409 }
        );
      }
      customerId = data.stripeCustomerId || undefined;
    } else if (res.status !== 404) {
      return NextResponse.json({ error: "Could not check your account. Please try again." }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Could not check your account. Please try again." }, { status: 502 });
  }
  // Buying while a pass is active extends it (the backend adds the days to the current end).
  const pass = await fetchPass(userId);

  const appUrl = (process.env.APP_URL || process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  if (!appUrl) {
    return NextResponse.json({ error: "Checkout isn't available right now." }, { status: 503 });
  }

  const metadata = { userId, product: "pass", days: String(PASS_DAYS) };
  try {
    const checkoutSession = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: priceId, quantity: 1 }],
      ...(customerId ? { customer: customerId } : { customer_email: session.user.email, customer_creation: "always" }),
      metadata,
      payment_intent_data: { metadata },
      success_url: `${appUrl}/app?pass=success`,
      cancel_url: `${appUrl}/pricing?checkout=cancelled`,
      allow_promotion_codes: true,
    });
    return NextResponse.json({ url: checkoutSession.url, extending: pass.active });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json({ error: "Couldn't start checkout. Please try again." }, { status: 502 });
  }
}
