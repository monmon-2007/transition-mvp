import { NextRequest } from "next/server";
import { backendJson, json, jsonError, relay, uuidParam } from "@/lib/severance/server";
import { requireAdmin } from "@/lib/severance/admin";

/**
 * POST /api/hardship/admin/{id} {decision: granted|declined|waitlist} → the founder's decision.
 * A grant calls the pass endpoint with source=hardship and a 90-day window; beyond the monthly
 * cap (20, or 10% of paid passes) the request is waitlisted instead.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return jsonError(404, "Not found.", "NOT_FOUND");
  const id = uuidParam((await params).id);
  if (!id) return jsonError(400, "Invalid request.", "BAD_REQUEST");
  const body = (await req.json().catch(() => ({}))) as { decision?: unknown };
  if (typeof body.decision !== "string" || !["granted", "declined", "waitlist"].includes(body.decision)) {
    return jsonError(400, "Decision must be granted, declined or waitlist.", "BAD_DECISION");
  }
  return relay(await backendJson(`/api/hardship/admin/${id}/decide`, json({ decision: body.decision, adminEmail: admin.email })));
}
