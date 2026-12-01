import { MetadataRoute } from "next";
import { SITEMAP_IDS } from "@/components/distribution/sitemaps";
import { absoluteUrl } from "@/components/distribution/site";

/**
 * Robots rules are prefix matches, so the private routes use patterns that don't catch
 * public pages: "/r/" (not "/r", which would block /refunds and /register), "/u$" and
 * "/u?" for the one-click unsubscribe endpoint, "/cal/" for calendar feeds.
 */
const DISALLOW = ["/api/", "/onboarding/", "/design", "/app", "/brief", "/agreement", "/hardship/admin", "/feedback", "/u$", "/u?", "/r/", "/cal/"];

export default function robots(): MetadataRoute.Robots {
  const agents = ["*", "GPTBot", "ClaudeBot", "PerplexityBot", "Googlebot"];
  return {
    // The named AI crawlers are explicitly allowed, for LLM exposure.
    rules: agents.map((userAgent) => ({ userAgent, allow: "/", disallow: DISALLOW })),
    sitemap: SITEMAP_IDS.map((id) => absoluteUrl(`/sitemap/${id}.xml`)),
  };
}
