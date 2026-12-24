import posthog from 'posthog-js';

/**
 * Centralized analytics events. Never pass names, emails, employers or job titles: /trust
 * says PostHog only gets pages visited and events. New properties must also be allowed in
 * anonymousAnalytics.ts to be sent for people who haven't accepted analytics cookies.
 */
export const analytics = {
  // Auth
  userSignedUp: () =>
    posthog.capture('user_signed_up'),
  userLoggedIn: (method: 'credentials' | 'google') =>
    posthog.capture('user_logged_in', { method }),

  // Free plan (/plan). No properties: the page promises that answers never leave the browser.
  freePlanStarted: () =>
    posthog.capture('free_plan_started'),
  freePlanCompleted: () =>
    posthog.capture('free_plan_completed'),
  freePlanSaved: () =>
    posthog.capture('free_plan_saved'),

  // Onboarding
  intakeCompleted: (props: Record<string, unknown>) =>
    posthog.capture('intake_completed', props),

  // Resume
  resumeUploaded: () =>
    posthog.capture('resume_uploaded'),
  resumeTailored: () =>
    posthog.capture('resume_tailored'),
  coverLetterGenerated: () =>
    posthog.capture('cover_letter_generated'),

  // Applications
  applicationAdded: (status: string) =>
    posthog.capture('application_added', { status }),
  applicationStatusChanged: (from: string, to: string) =>
    posthog.capture('application_status_changed', { from, to }),

  // Tasks
  taskCompleted: (category: string) =>
    posthog.capture('task_completed', { category }),

  // Jobs
  jobSaved: () =>
    posthog.capture('job_saved'),
  jobSuggestionsViewed: () =>
    posthog.capture('job_suggestions_viewed'),

  // Negotiation
  negotiationEmailGenerated: () =>
    posthog.capture('negotiation_email_generated'),

  // Subscription
  checkoutStarted: (plan: string) =>
    posthog.capture('checkout_started', { plan }),
  subscriptionActivated: (plan: string) =>
    posthog.capture('subscription_activated', { plan }),

  // Feature gates
  upgradePromptShown: (feature: string) =>
    posthog.capture('upgrade_prompt_shown', { feature }),
  pricingPageViewed: () =>
    posthog.capture('pricing_page_viewed'),

  // Landing page
  ctaClicked: (location: string) =>
    posthog.capture('cta_clicked', { location }),
};
