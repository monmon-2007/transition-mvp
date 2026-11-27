/**
 * Plans shown on the landing page and /pricing. Single source of truth, so the two
 * pages can't drift apart again.
 *
 * The Transition Pass is a one-time payment for 90 days of access with no auto-renewal:
 * people need help most in the first weeks after a layoff and leave once they're hired,
 * which a monthly subscription fits badly. Existing monthly subscribers keep their plan
 * until they cancel; new monthly sign-ups are no longer offered.
 */

export const PASS_DAYS = 90;
/** Display price. Must match the Stripe price configured in STRIPE_PASS_PRICE_ID. */
export const PASS_PRICE_USD = 59;

export type PlanId = "free" | "pass";

export type Plan = {
  id: PlanId;
  name: string;
  price: string;
  cadence: string;
  description: string;
  features: string[];
  cta: string;
  highlighted: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "always free",
    description: "Every deadline and the money math, sorted in minutes.",
    features: [
      "Personal deadline plan: severance, COBRA, unemployment, equity and visa",
      "Every date explained, with its source",
      "Runway, unemployment and COBRA-vs-Marketplace calculators",
      "Step-by-step action plan",
      "One resume",
    ],
    cta: "Build my plan",
    highlighted: false,
  },
  {
    id: "pass",
    name: "Transition Pass",
    price: `$${PASS_PRICE_USD}`,
    cadence: `one time · ${PASS_DAYS} days`,
    description: "Everything for the weeks that matter most. No subscription.",
    features: [
      "Everything in Free",
      "Upload your severance agreement: deadlines and terms pulled out for you",
      "Plain-language explanation of every clause, plus questions for your lawyer",
      "AI resume tailoring and cover letters, unlimited",
      "Offer comparison and negotiation help",
      `${PASS_DAYS} days of access. It never renews or charges you again.`,
    ],
    cta: "Get the Transition Pass",
    highlighted: true,
  },
];
