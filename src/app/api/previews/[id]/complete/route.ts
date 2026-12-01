import { NextRequest } from "next/server";
import { backendJson, json, jsonError, relay, sessionUser, unauthorized, uuidParam } from "@/lib/severance/server";

export const maxDuration = 60;

/** POST /api/previews/{id}/complete → the backend assembles, checks and encrypts the file and starts extraction (202). */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const id = uuidParam((await params).id);
  if (!id) return jsonError(400, "Invalid agreement.", "BAD_REQUEST");
  return relay(await backendJson(`/api/previews/${id}/complete`, json({ userId: user.id })));
}
