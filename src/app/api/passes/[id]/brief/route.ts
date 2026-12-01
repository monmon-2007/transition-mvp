import { NextRequest } from "next/server";
import { backendJson, jsonError, relay, sessionUser, unauthorized, uuidParam } from "@/lib/severance/server";

/** GET /api/passes/{passId}/brief → the brief's data for the signed-in pass holder (402 when the pass ended). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const passId = uuidParam((await params).id);
  if (!passId) return jsonError(400, "Invalid pass.", "BAD_REQUEST");
  const result = await backendJson(`/api/passes/${passId}/brief?userId=${user.id}`);
  const res = relay(result);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
