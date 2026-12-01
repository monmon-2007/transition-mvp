import { NextRequest } from "next/server";
import { backendJson, jsonError, relay, sessionUser, unauthorized, uuidParam } from "@/lib/severance/server";

/**
 * GET    /api/previews/{id} → the gated view: free (every date, header, 2 clauses, titles for the
 *        rest; locked wording never leaves the server) or full with an active pass.
 * DELETE /api/previews/{id} → deletes the file and extraction now.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const id = uuidParam((await params).id);
  if (!id) return jsonError(400, "Invalid agreement.", "BAD_REQUEST");
  const res = relay(await backendJson(`/api/previews/${id}?userId=${user.id}`));
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const id = uuidParam((await params).id);
  if (!id) return jsonError(400, "Invalid agreement.", "BAD_REQUEST");
  return relay(await backendJson(`/api/previews/${id}?userId=${user.id}`, { method: "DELETE" }));
}
