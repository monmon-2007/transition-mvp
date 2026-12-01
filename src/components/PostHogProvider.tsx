"use client";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider, usePostHog } from "posthog-js/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, Suspense } from "react";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY || "phc_PLACEHOLDER_REPLACE_WITH_YOUR_KEY";
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

// Query params that must never be sent to analytics (reset/verify tokens, emails).
const SENSITIVE_PARAMS = ["token", "email"];

function stripSensitiveParams(url: string): string {
  try {
    const parsed = new URL(url, "http://placeholder.invalid");
    let changed = false;
    for (const key of SENSITIVE_PARAMS) {
      if (parsed.searchParams.has(key)) {
        parsed.searchParams.delete(key);
        changed = true;
      }
    }
    if (!changed) return url;
    const isAbsolute = /^[a-z][a-z0-9+.-]*:/i.test(url);
    const rest = parsed.pathname + (parsed.search || "") + parsed.hash;
    return isAbsolute ? parsed.origin + rest : rest;
  } catch {
    return url;
  }
}

const URL_PROPERTIES = ["$current_url", "$referrer", "$initial_current_url", "$initial_referrer", "$pathname"];

if (typeof window !== "undefined" && POSTHOG_KEY !== "phc_PLACEHOLDER_REPLACE_WITH_YOUR_KEY") {
  const consent = localStorage.getItem("novapivots:cookie-consent");
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only",
    capture_pageview: false, // We track manually below
    capture_pageleave: true,
    // No session replay anywhere: the free tools promise that nothing you type leaves the browser.
    disable_session_recording: true,
    opt_out_capturing_by_default: consent !== "accepted",
    // Also scrub URLs on automatically captured events (pageleave, autocapture).
    sanitize_properties: (properties: Record<string, any>) => {
      for (const key of URL_PROPERTIES) {
        if (typeof properties[key] === "string") {
          properties[key] = stripSensitiveParams(properties[key]);
        }
      }
      return properties;
    },
  });
  // If user previously accepted, opt in
  if (consent === "accepted") posthog.opt_in_capturing();
}

function PageviewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ph = usePostHog();

  useEffect(() => {
    if (pathname) {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      SENSITIVE_PARAMS.forEach((key) => params.delete(key));
      const query = params.toString();
      const url = window.location.origin + pathname + (query ? `?${query}` : "");
      ph?.capture("$pageview", { $current_url: url });
    }
  }, [pathname, searchParams, ph]);

  return null;
}

function IdentityTracker() {
  const { data: session, status } = useSession();
  const ph = usePostHog();

  useEffect(() => {
    if (status === "authenticated" && session?.user?.email) {
      ph?.identify(session.user.email, {
        email: session.user.email,
        name: session.user.name,
      });
    } else if (status === "unauthenticated") {
      ph?.reset();
    }
  }, [status, session, ph]);

  return null;
}

export default function PostHogProvider({ children }: { children: React.ReactNode }) {
  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PageviewTracker />
        <IdentityTracker />
      </Suspense>
      {children}
    </PHProvider>
  );
}
