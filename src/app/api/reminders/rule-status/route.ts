import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";

/**
 * The weekly DHS-rule monitor's flag (RIN 1615-AD22), public and cached for an hour. When
 * showUpdatingBanner is true, the visa timeline shows bannerText ("A final rule was
 * published on {date}; we're updating your timeline.") until the founder acknowledges it.
 */
export async function GET() {
  try {
    const res = await backendFetch("/api/rulewatch/status", { cache: "no-store" });
    if (!res.ok) return NextResponse.json({ error: "Unavailable" }, { status: 502 });
    const s = (await res.json()) as Record<string, unknown>;
    const body = {
      rin: s.rin,
      docket: s.docket,
      status: s.status,
      finalRuleDetected: s.finalRuleDetected === true,
      finalRulePublishedOn: s.finalRulePublishedOn ?? null,
      finalRuleEffectiveOn: s.finalRuleEffectiveOn ?? null,
      finalRuleUrl: s.finalRuleUrl ?? null,
      showUpdatingBanner: s.showUpdatingBanner === true,
      bannerText: s.bannerText ?? null,
      lastCheckedOn: s.lastSuccessAt ?? null,
      stale: s.stale === true,
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Unavailable" }, { status: 502 });
  }
}
