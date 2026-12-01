import { NextRequest } from "next/server";
import { backendJson, json, jsonError, relay, uuidParam } from "@/lib/severance/server";
import { requireAdmin } from "@/lib/severance/admin";

/**
 * POST /api/testimonials/admin/{id}
 *   {action: "edit", displayText} → a length or typo edit (cuts marked "[...]"); unpublishes until the author re-approves
 *   {action: "publish"} / {action: "unpublish"}
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return jsonError(404, "Not found.", "NOT_FOUND");
  const id = uuidParam((await params).id);
  if (!id) return jsonError(400, "Invalid request.", "BAD_REQUEST");
  const body = (await req.json().catch(() => ({}))) as { action?: unknown; displayText?: unknown };
  if (body.action === "edit" && typeof body.displayText === "string") {
    return relay(await backendJson(`/api/testimonials/admin/${id}/edit`, json({ displayText: body.displayText.slice(0, 2000) })));
  }
  if (body.action === "publish" || body.action === "unpublish") {
    return relay(await backendJson(`/api/testimonials/admin/${id}/publish`, json({ publish: body.action === "publish" })));
  }
  return jsonError(400, "Unknown action.", "BAD_REQUEST");
}
