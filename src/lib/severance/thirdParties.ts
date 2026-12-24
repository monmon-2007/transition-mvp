/**
 * Services the frontend shares user data with, for the export's third_parties.json (which
 * meets Washington MHMDA's list-every-third-party rule) and the trust page. Only services that
 * are actually configured are listed. The backend adds Anthropic and its own hosts.
 */
export type ThirdParty = { name: string; purpose: string; dataShared: string; contact: string };

export function frontendThirdParties(env: Record<string, string | undefined> = process.env): ThirdParty[] {
  const out: ThirdParty[] = [
    {
      name: "Vercel",
      purpose: "Hosts the NovaPivots website and its server functions, and counts page views without cookies.",
      dataShared: "Requests to the website, including your IP address and anything you submit.",
      contact: "https://vercel.com/legal/privacy-policy",
    },
  ];
  if (env.STRIPE_SECRET_KEY) {
    out.push({
      name: "Stripe",
      purpose: "Processes payments and refunds for the Severance Pass.",
      dataShared: "Your email, payment details you give Stripe, and the purchase.",
      contact: "https://stripe.com/privacy",
    });
  }
  if (env.RESEND_API_KEY) {
    out.push({
      name: "Resend",
      purpose: "Sends account and reminder emails.",
      dataShared: "Your email address and the content of emails we send you.",
      contact: "https://resend.com/legal/privacy-policy",
    });
  }
  if (env.TURNSTILE_SECRET_KEY) {
    out.push({
      name: "Cloudflare (Turnstile)",
      purpose: "Checks that an agreement upload comes from a person, not a bot.",
      dataShared: "Browser signals and your IP address during the check.",
      contact: "https://www.cloudflare.com/privacypolicy/",
    });
  }
  if (env.GOOGLE_CLIENT_ID) {
    out.push({
      name: "Google",
      purpose: "Sign in with Google, if you use it.",
      dataShared: "Your Google account's name, email and profile picture.",
      contact: "https://policies.google.com/privacy",
    });
  }
  if (env.MARKETPLACE_API_KEY) {
    out.push({
      name: "HealthCare.gov Marketplace API (CMS)",
      purpose: "Looks up health plan prices for the coverage comparison.",
      dataShared: "ZIP code, ages and household size only.",
      contact: "https://www.healthcare.gov/privacy/",
    });
  }
  if (env.NEXT_PUBLIC_POSTHOG_KEY) {
    out.push({
      name: "PostHog",
      purpose: "Counts page views and product events. It uses cookies only if you accepted analytics cookies.",
      dataShared: "Pages visited and events, plus your browser type and IP address, which are turned into a code that changes daily. If you accepted analytics cookies, a random identifier is used instead.",
      contact: "https://posthog.com/privacy",
    });
  }
  if (env.NEXT_PUBLIC_SENTRY_DSN || env.SENTRY_DSN) {
    out.push({
      name: "Sentry",
      purpose: "Reports errors so we can fix them.",
      dataShared: "Technical details of an error, which can include the page and your IP address.",
      contact: "https://sentry.io/privacy/",
    });
  }
  return out;
}

/** The backend's own processors, mirrored for the trust page. */
export const BACKEND_THIRD_PARTIES: ThirdParty[] = [
  {
    name: "Anthropic",
    purpose: "Reads agreements you upload to find their dates and quote their clauses (Claude API).",
    dataShared: "Uploaded agreement files and their text; your Find in my agreement searches.",
    contact: "https://www.anthropic.com/legal/privacy",
  },
  {
    name: "Railway",
    purpose: "Hosts the NovaPivots backend service and database.",
    dataShared: "Stored account data, including encrypted agreement files.",
    contact: "https://railway.com/legal/privacy",
  },
];
