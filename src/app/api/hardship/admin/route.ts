import { NextRequest } from "next/server";
import { backendJson, jsonError, relay } from "@/lib/severance/server";
import { requireAdmin } from "@/lib/severance/admin";

/** GET /api/hardship/admin?status= → requests and this month's cap. Founder only (ADMIN_EMAILS). */
export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) return jsonError(404, "Not found.", "NOT_FOUND");
  const status = req.nextUrl.searchParams.get("status");
  const q = status && /^(pending|granted|declined|waitlist)$/.test(status) ? `?status=${status}` : "";
  return relay(await backendJson(`/api/hardship/admin${q}`));
}
