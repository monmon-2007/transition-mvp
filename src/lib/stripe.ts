import Stripe from "stripe";

let stripeClient: Stripe | null = null;

/**
 * Lazily create the Stripe client so importing this module (or anything that
 * imports it) never throws when STRIPE_SECRET_KEY is unset — only the routes
 * that actually call Stripe fail, at request time.
 */
export function getStripe(): Stripe {
  if (stripeClient) return stripeClient;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  stripeClient = new Stripe(key, {
    apiVersion: "2026-05-27.dahlia",
    typescript: true,
  });
  return stripeClient;
}

/** Price IDs — set these in .env.local after creating products in Stripe Dashboard */
export const PRICE_IDS = {
  pro_monthly: process.env.STRIPE_PRO_PRICE_ID || "",
  pro_plus_monthly: process.env.STRIPE_PRO_PLUS_PRICE_ID || "",
  /** One-time price for the 90-day Transition Pass. */
  pass: process.env.STRIPE_PASS_PRICE_ID || "",
} as const;

export function getPassPriceId(): string {
  if (!PRICE_IDS.pass) throw new Error("Stripe price ID not configured for the Transition Pass");
  return PRICE_IDS.pass;
}

/** Map plan names to price IDs */
export function getPriceId(plan: "pro" | "pro_plus"): string {
  const id = plan === "pro" ? PRICE_IDS.pro_monthly : PRICE_IDS.pro_plus_monthly;
  if (!id) throw new Error(`Stripe price ID not configured for ${plan}`);
  return id;
}

export type { SubscriptionTier } from "@/lib/subscriptionTiers";
export { TIER_LIMITS } from "@/lib/subscriptionTiers";
