import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" }, // company logos from job boards
    ],
  },
  poweredByHeader: false,
  reactStrictMode: true,
  // The signed-in app moved from /onboarding/layoff/* to /app/*. Keep old links
  // (emails, bookmarks) working. Frozen features (applications, calendar, skills,
  // network) go to the overview.
  async redirects() {
    return [
      { source: "/onboarding/layoff/dashboard", destination: "/app", permanent: false },
      { source: "/onboarding/layoff/tasks", destination: "/app/plan", permanent: false },
      { source: "/onboarding/layoff/severance", destination: "/app/severance", permanent: false },
      { source: "/onboarding/layoff/runway", destination: "/app/money", permanent: false },
      { source: "/onboarding/layoff/resumes", destination: "/app/resume", permanent: false },
      { source: "/onboarding/layoff/summary", destination: "/app/summary", permanent: false },
      { source: "/onboarding/layoff/:frozen(applications|calendar|skills|network)", destination: "/app", permanent: false },
      // Retired pages, and the old share image that other sites may still link to.
      { source: "/:retired(roadmap|paths)", destination: "/", permanent: true },
      { source: "/og-image.png", destination: "/opengraph-image", permanent: true },
    ];
  },
};

// Validate critical env vars at build/startup
const requiredEnvVars = ["NEXTAUTH_SECRET"] as const;

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar] && process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

// Warn about optional but important vars
const optionalEnvVars = ["ANTHROPIC_API_KEY", "RESEND_API_KEY"] as const;
for (const envVar of optionalEnvVars) {
  if (!process.env[envVar] && process.env.NODE_ENV === "production") {
    console.warn(`Warning: ${envVar} is not set. Some features will be unavailable.`);
  }
}

export default withSentryConfig(nextConfig, {
  silent: true,
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
  telemetry: false,
});
