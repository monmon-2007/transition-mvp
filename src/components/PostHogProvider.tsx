"use client";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, Suspense } from "react";
import { scrubAnalyticsProperties } from "@/lib/analyticsUrl";
import { toAnonymousEvent } from "@/lib/anonymousAnalytics";
import { hasAnalyticsConsent, useAnalyticsConsent } from "@/lib/cookieConsent";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

/** Pages that show someone's own details: clicks there are never captured automatically. */
const PRIVATE_PAGES = [/\/(app|onboarding|agreement|brief|login|reset-password|verify-email)(\/|\?|#|$)/];

/**
 * Without consent, PostHog runs in its cookieless mode: visits are counted and nothing is stored
 * on the device. Decided once per page load, because PostHog can't switch to cookies midway:
 * accepting takes effect on the next full page load, declining stops the cookies right away.
 */
const usesCookies = typeof window !== "undefined" && hasAnalyticsConsent();

/** Matches PostHog's own opt-in state to the cookie banner choice. */
function syncConsent() {
  if (!usesCookies) return;
  if (hasAnalyticsConsent()) {
    if (!posthog.has_opted_in_capturing()) posthog.opt_in_capturing({ captureEventName: false });
  } else if (!posthog.has_opted_out_capturing()) {
    posthog.opt_out_capturing();
  }
}

if (typeof window !== "undefined" && POSTHOG_KEY) {
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only",
    capture_pageview: false, // We track manually below
    ...(usesCookies
      ? {
          capture_pageleave: true,
          autocapture: { url_ignorelist: PRIVATE_PAGES },
          opt_out_capturing_by_default: true,
          opt_out_persistence_by_default: true, // Declining later also deletes the cookie
        }
      : {
          // Needs "Enable cookieless tracking" in PostHog's settings, or PostHog drops these events.
          cookieless_mode: "always" as const,
          capture_pageleave: false,
          autocapture: false,
          advanced_disable_flags: true,
        }),
    // No session replay anywhere: the free tools promise that nothing you type leaves the browser.
    disable_session_recording: true,
    // The security policy blocks PostHog's extra scripts (surveys, replay), and we don't use them.
    disable_external_dependency_loading: true,
    // Last stop before anything is sent: no tokens, emails or private ids in URLs.
    before_send: (captured) => {
      if (!captured || (usesCookies && !hasAnalyticsConsent())) return null;
      const event = usesCookies ? captured : toAnonymousEvent(captured);
      if (!event) return null;
      return {
        ...event,
        properties: scrubAnalyticsProperties(event.properties),
        $set: event.$set && scrubAnalyticsProperties(event.$set),
        $set_once: event.$set_once && scrubAnalyticsProperties(event.$set_once),
      };
    },
  });
  if (usesCookies) {
    // Earlier versions used the account email as the visitor id. Swap it for a random one.
    if (posthog.get_distinct_id()?.includes("@")) posthog.reset();
    syncConsent();
  } else {
    // Clears what's left from before someone declined: PostHog's copy of the choice and its tab ids.
    posthog.clear_opt_in_out_capturing();
    try {
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith(`ph_${POSTHOG_KEY}`))
        .forEach((key) => sessionStorage.removeItem(key));
    } catch {
      // Storage is blocked, so there's nothing to clear.
    }
  }
}

function PageviewTracker() {
  const pathname = usePathname();
  const query = useSearchParams()?.toString() ?? "";
  const consented = useAnalyticsConsent();

  useEffect(() => {
    if (POSTHOG_KEY) syncConsent();
  }, [consented]);

  useEffect(() => {
    if (POSTHOG_KEY && pathname) {
      posthog.capture("$pageview", {
        $current_url: window.location.origin + pathname + (query ? `?${query}` : ""),
      });
    }
  }, [pathname, query]);

  return null;
}

export default function PostHogProvider({ children }: { children: React.ReactNode }) {
  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PageviewTracker />
      </Suspense>
      {children}
    </PHProvider>
  );
}
