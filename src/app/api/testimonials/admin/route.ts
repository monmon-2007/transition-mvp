import { backendJson, jsonError, relay } from "@/lib/severance/server";
import { requireAdmin } from "@/lib/severance/admin";

/** GET /api/testimonials/admin → every testimonial with its consent state. Founder only (ADMIN_EMAILS). */
export async function GET() {
  if (!(await requireAdmin())) return jsonError(404, "Not found.", "NOT_FOUND");
  return relay(await backendJson("/api/testimonials/admin"));
}
