/**
 * Plans and the approved price copy (report edge 4). Single source of truth: the landing
 * page, /pricing, paywall cards, Stripe Checkout's custom text and the success page all read
 * these strings, so the price a buyer sees never changes between screens.
 *
 * The Severance Pass is a one-time payment for 90 days of access with no auto-renewal.
 * Existing monthly subscribers keep their plan until they cancel; monthly plans aren't sold.
 *
 * Copy rules: urgency only from the user's own dates; "guarantee" only because every
 * request inside 14 days is honored; no countdowns, scarcity, strikethrough lawyer prices,
 * "review", "risk" or "lawyer-grade".
 */

export const PASS_DAYS = 90;
/** Display price. Must match the Stripe price configured in STRIPE_PASS_PRICE_ID. */
export const PASS_PRICE_USD = 59;
/** Self-serve refund window. Keep in sync with /refunds and the terms. */
export const REFUND_WINDOW_DAYS = 14;

/** [Price, everywhere] */
export const PRICE_STRING =
  `$${PASS_PRICE_USD} one-time (USD) · ${PASS_DAYS} days of access · no subscription, no auto-renew · ${REFUND_WINDOW_DAYS}-day full refund`;

/** [Next to every buy button] */
export const BUY_BUTTON_NOTE = `${REFUND_WINDOW_DAYS}-day full refund. One click in your account, no questions asked.`;

/** [Near Stripe's pay button] Sent as Checkout's custom submit text. */
export const CHECKOUT_SUBMIT_NOTE = `One-time $${PASS_PRICE_USD}. No subscription. ${REFUND_WINDOW_DAYS}-day full refund.`;

/** [Receipt and success page] */
export const RECEIPT_NOTE =
  `Changed your mind? Refunds take one click for ${REFUND_WINDOW_DAYS} days. Banks usually show the credit in 5–10 business days.`;

/** [Pricing-page anchor] Dated; never shown as a strikethrough or "compare at". */
export const LAWYER_ANCHOR =
  "Lawyers' flat-fee severance reviews commonly run $240–$1,200 (average about $570 in ContractsCounsel bids, Oct 2026). Many bar referral services offer a first 30-minute consult for $25–$50. NovaPivots is not a lawyer; it helps you use that time well.";

/** [Pricing page] Hardship link (report edge 15). */
export const HARDSHIP_LINK_COPY =
  `Can't afford $${PASS_PRICE_USD} right now? Ask for a free pass. We grant a limited number each month.`;

/** The Stripe-hosted Checkout note shown beside our buy buttons. */
export const PAYMENTS_BY_STRIPE = "Payments by Stripe. You pay on Stripe's secure checkout page.";

/** Decline buttons read "Not now" (no confirmshaming). */
export const DECLINE_LABEL = "Not now";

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
    description: "See what's in your agreement, and every deadline around it.",
    features: [
      "A preview of your own agreement: every date it contains and 2 clauses explained",
      "Personal deadline plan: severance, COBRA, unemployment, equity and visa",
      "Every plan date with the rule and source behind it",
      "Runway, unemployment and COBRA-vs-Marketplace calculators",
      "Job-search tools, with up to 10 AI resume and cover-letter drafts a month",
    ],
    cta: "Build my plan",
    highlighted: false,
  },
  {
    id: "pass",
    name: "Severance Pass",
    price: `$${PASS_PRICE_USD}`,
    cadence: `one-time · ${PASS_DAYS} days`,
    description: "Know what your agreement says and what to ask, before you talk to HR or a lawyer.",
    features: [
      "Every clause in your agreement explained, with its exact words and page",
      "Questions you may want to ask a lawyer, clause by clause",
      "A lawyer-ready brief to print or save as PDF",
      "Find in my agreement: the exact quote and page for any topic",
      `${PASS_DAYS} days of access. It never renews or charges you again.`,
    ],
    cta: "Get the Severance Pass",
    highlighted: true,
  },
];
