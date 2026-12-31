/**
 * Sitemap entries (report edges 18 and 19): a core sitemap plus one per WARN state.
 * Only pages that pass every indexing gate are listed, and `lastModified` moves only when
 * the page's data changes (notice `updated_on`, rules check date).
 */

import type { MetadataRoute } from "next";
import { finalPayStateSlug, verifiedFinalPayStates } from "@/lib/rules/finalPay";
import { RULES_LAST_CHECKED } from "@/lib/deadlines";
import { TOOL_LIST, toolPath } from "./calculators/registry";
import { FINAL_PAY_PAGES_UPDATED } from "./finalPayPages";
import { GUIDE_LIST, guidePath } from "./guides";
import { EXAMPLE_READ_ON } from "@/lib/severance/exampleAgreement";
import { EXAMPLE_PATH } from "@/lib/severance/startLink";
import { absoluteUrl } from "./site";
import { WARN_STATE_CODES, type WarnStateCode } from "./states";
import { companyIndexable, hubIndexable, indexPageIndexable, noticeIndexable, type GateContext } from "./warn/gates";
import { companyPath, hubPath, noticePath } from "./warn/urls";
import type { WarnDataset } from "./warn/types";

export const SITEMAP_IDS = ["core", ...WARN_STATE_CODES.map((c) => `warn-${c.toLowerCase()}`)] as const;

const day = (iso: string | null | undefined) => (iso ? new Date(`${iso}T00:00:00Z`) : undefined);

export function coreEntries(data: WarnDataset, ctx: GateContext): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/plan"), lastModified: day(RULES_LAST_CHECKED), changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/get-ready"), lastModified: day(RULES_LAST_CHECKED), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl(EXAMPLE_PATH), lastModified: day(EXAMPLE_READ_ON), changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/pricing"), lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/trust"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/tools"), lastModified: day(RULES_LAST_CHECKED), changeFrequency: "monthly", priority: 0.7 },
    ...TOOL_LIST.map((t) => ({ url: absoluteUrl(toolPath(t.slug)), lastModified: day(t.updatedOn ?? RULES_LAST_CHECKED), changeFrequency: "monthly" as const, priority: 0.8 })),
    ...GUIDE_LIST.map((g) => ({ url: absoluteUrl(guidePath(g.slug)), lastModified: day(g.checkedOn ?? RULES_LAST_CHECKED), changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: absoluteUrl("/tools/final-paycheck-deadline"), lastModified: day(FINAL_PAY_PAGES_UPDATED), changeFrequency: "monthly", priority: 0.7 },
    ...verifiedFinalPayStates().map((s) => ({ url: absoluteUrl(`/tools/final-paycheck-deadline/${finalPayStateSlug(s)}`), lastModified: day(FINAL_PAY_PAGES_UPDATED), changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: absoluteUrl("/free-plan"), lastModified: day(RULES_LAST_CHECKED), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/login"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/privacy"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/terms"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
  if (indexPageIndexable(false, ctx)) {
    entries.push({ url: absoluteUrl("/layoffs"), lastModified: day(data.meta.data_changed_on), changeFrequency: "daily", priority: 0.7 });
  }
  for (const code of WARN_STATE_CODES) {
    if (hubIndexable(code, ctx)) {
      entries.push({ url: absoluteUrl(hubPath(code)), lastModified: day(data.meta.data_changed_on), changeFrequency: "daily", priority: 0.7 });
    }
  }
  return entries;
}

/** Indexed notice pages in a state, and indexed company pages whose main state it is. */
export function stateEntries(code: WarnStateCode, data: WarnDataset, ctx: GateContext): MetadataRoute.Sitemap {
  const notices: MetadataRoute.Sitemap = data.notices
    .filter((n) => n.state === code && noticeIndexable(n, ctx))
    .map((n) => ({ url: absoluteUrl(noticePath(n)), lastModified: day(n.updated_on), changeFrequency: "weekly", priority: 0.6 }));
  const companies: MetadataRoute.Sitemap = data.companies
    .filter((c) => c.primary_state === code && companyIndexable(data.notices.filter((n) => n.company_slug === c.company_slug), ctx))
    .map((c) => ({ url: absoluteUrl(companyPath(c.company_slug)), lastModified: day(c.updated_on), changeFrequency: "weekly", priority: 0.6 }));
  return [...companies, ...notices];
}

export function sitemapFor(id: string, data: WarnDataset, ctx: GateContext): MetadataRoute.Sitemap {
  if (id === "core") return coreEntries(data, ctx);
  const code = id.replace(/^warn-/, "").toUpperCase();
  return (WARN_STATE_CODES as readonly string[]).includes(code) ? stateEntries(code as WarnStateCode, data, ctx) : [];
}
