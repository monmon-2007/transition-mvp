/**
 * Subscription tiers and feature limits. Kept separate from `@/lib/stripe` so
 * importing them never requires STRIPE_SECRET_KEY (and is safe client-side).
 */
export type SubscriptionTier = "free" | "pro" | "pro_plus";

/**
 * Feature limits per tier. The Severance Pass (tier pro_plus) is about the severance agreement.
 * Job-search tools are free for everyone; the ones that call the AI share a monthly allowance
 * kept by the backend (see lib/aiWriting.ts), the same with or without a pass.
 */
export const TIER_LIMITS: Record<SubscriptionTier, {
  maxApplications: number;
  maxResumes: number;
  aiResumeTailoring: boolean;
  aiCoverLetter: boolean;
  aiJobMatch: boolean;
  aiSeveranceAnalysis: boolean;
  /** The email to HR about severance terms. The job-offer guide is free. */
  offerNegotiation: boolean;
  salaryBenchmark: boolean;
  prioritySupport: boolean;
  /** Plan-by-plan Marketplace comparison (the free tier gets the summary). */
  coverageComparison: boolean;
}> = {
  free: {
    maxApplications: 10,
    maxResumes: Infinity,
    aiResumeTailoring: true,
    aiCoverLetter: true,
    aiJobMatch: true,
    aiSeveranceAnalysis: false,
    offerNegotiation: false,
    salaryBenchmark: false,
    prioritySupport: false,
    coverageComparison: false,
  },
  pro: {
    maxApplications: Infinity,
    maxResumes: Infinity,
    aiResumeTailoring: true,
    aiCoverLetter: true,
    aiJobMatch: true,
    aiSeveranceAnalysis: false,
    offerNegotiation: false,
    salaryBenchmark: false,
    prioritySupport: false,
    coverageComparison: false,
  },
  pro_plus: {
    maxApplications: Infinity,
    maxResumes: Infinity,
    aiResumeTailoring: true,
    aiCoverLetter: true,
    aiJobMatch: true,
    aiSeveranceAnalysis: true,
    offerNegotiation: true,
    salaryBenchmark: true,
    prioritySupport: true,
    coverageComparison: true,
  },
};

/** Only these Stripe-derived statuses grant paid features. */
export const ENTITLED_STATUSES = new Set(["active", "trialing"]);

export function isEntitledStatus(status: string | null | undefined): boolean {
  return !!status && ENTITLED_STATUSES.has(status);
}
