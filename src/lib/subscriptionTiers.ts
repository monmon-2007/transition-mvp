/**
 * Subscription tiers and feature limits. Kept separate from `@/lib/stripe` so
 * importing them never requires STRIPE_SECRET_KEY (and is safe client-side).
 */
export type SubscriptionTier = "free" | "pro" | "pro_plus";

/** Feature limits per tier */
export const TIER_LIMITS: Record<SubscriptionTier, {
  maxApplications: number;
  maxResumes: number;
  aiResumeTailoring: boolean;
  aiCoverLetter: boolean;
  aiJobMatch: boolean;
  aiSeveranceAnalysis: boolean;
  offerNegotiation: boolean;
  salaryBenchmark: boolean;
  prioritySupport: boolean;
  /** Plan-by-plan Marketplace comparison (the free tier gets the summary). */
  coverageComparison: boolean;
}> = {
  free: {
    maxApplications: 10,
    maxResumes: 1,
    aiResumeTailoring: false,
    aiCoverLetter: false,
    aiJobMatch: false,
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
