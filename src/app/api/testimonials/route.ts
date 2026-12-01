import { NextRequest, NextResponse } from "next/server";
import { backendJson, json, jsonError, relay, sessionUser, unauthorized } from "@/lib/severance/server";
import { TESTIMONIAL_CONSENT_VERSION } from "@/lib/severance/copy";

/**
 * GET  /api/testimonials → published testimonials with their disclosures (public; empty until some exist).
 * POST /api/testimonials {text, displayName?, consentToPublish, relationship?} → stores one (any sentiment).
 */
export async function GET() {
  const result = await backendJson("/api/testimonials/public");
  if (result.status !== 200) return NextResponse.json({ testimonials: [] });
  return NextResponse.json(result.data, { headers: { "Cache-Control": "public, max-age=300" } });
}

export async function POST(req: NextRequest) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.text !== "string") return jsonError(400, "Please write a few words.", "EMPTY");
  return relay(await backendJson("/api/testimonials", json({
    userId: user.id,
    text: body.text.slice(0, 2000),
    displayName: typeof body.displayName === "string" ? body.displayName.slice(0, 60) : null,
    consentToPublish: body.consentToPublish === true,
    consentTextVersion: body.consentToPublish === true ? TESTIMONIAL_CONSENT_VERSION : null,
    relationship: body.relationship === "friend_family" ? "friend_family" : "none",
  })));
}
