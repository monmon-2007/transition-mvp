import type { MetadataRoute } from "next";
import { SITEMAP_IDS, sitemapFor } from "@/components/distribution/sitemaps";
import { OPEN_WARN_STATES } from "@/components/distribution/site";
import { WARN_DATA, WARN_META } from "@/components/distribution/warn/data";
import { gateContext } from "@/components/distribution/warn/gates";

/**
 * Sitemaps at /sitemap/core.xml and /sitemap/warn-{state}.xml (per-state sitemaps for the
 * WARN pages, report edge 19). robots.ts lists every one, since Next.js doesn't generate a
 * sitemap index for generateSitemaps.
 */
export async function generateSitemaps() {
  return SITEMAP_IDS.map((id) => ({ id }));
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  return sitemapFor(await id, WARN_DATA, gateContext(WARN_META, OPEN_WARN_STATES));
}
