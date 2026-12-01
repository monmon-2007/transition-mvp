import { NextRequest } from "next/server";
import { backendJson, json, jsonError, relay, sessionUser, unauthorized, uuidParam } from "@/lib/severance/server";
import { TESTIMONIAL_CONSENT_VERSION } from "@/lib/severance/copy";

/**
 * POST   /api/testimonials/{id} {action: "approve"|"withdraw"} → the author approves an edited
 *        version (and consents) or withdraws consent.
 * DELETE /api/testimonials/{id} → deletes it (a once-published one is unpublished and kept as a record).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const id = uuidParam((await params).id);
  if (!id) return jsonError(400, "Invalid request.", "BAD_REQUEST");
  const body = (await req.json().catch(() => ({}))) as { action?: unknown };
  if (body.action === "approve") {
    return relay(await backendJson(`/api/testimonials/${id}/approve`, json({ userId: user.id, consentTextVersion: TESTIMONIAL_CONSENT_VERSION })));
  }
  if (body.action === "withdraw") {
    return relay(await backendJson(`/api/testimonials/${id}/withdraw`, json({ userId: user.id })));
  }
  return jsonError(400, "Unknown action.", "BAD_REQUEST");
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const id = uuidParam((await params).id);
  if (!id) return jsonError(400, "Invalid request.", "BAD_REQUEST");
  return relay(await backendJson(`/api/testimonials/${id}?userId=${user.id}`, { method: "DELETE" }));
}
