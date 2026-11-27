import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/onboarding/", "/design"],
      },
      // Explicitly allow major AI crawlers for LLM exposure
      {
        userAgent: "GPTBot",
        allow: "/",
        disallow: ["/api/", "/onboarding/", "/design"],
      },
      {
        userAgent: "ClaudeBot",
        allow: "/",
        disallow: ["/api/", "/onboarding/", "/design"],
      },
      {
        userAgent: "PerplexityBot",
        allow: "/",
        disallow: ["/api/", "/onboarding/", "/design"],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: ["/api/", "/onboarding/", "/design"],
      },
    ],
    sitemap: "https://www.novapivots.com/sitemap.xml",
  };
}
