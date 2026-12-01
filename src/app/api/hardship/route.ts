import { NextRequest, NextResponse } from "next/server";
import { backendJson, json, jsonError, relay, sessionUser, unauthorized } from "@/lib/severance/server";
import { HARDSHIP_AUTO_REPLY } from "@/lib/severance/copy";
import { sendPlainEmail } from "@/lib/severance/mail";

/**
 * GET  /api/hardship → the signed-in user's latest hardship request (204 if none).
 * POST /api/hardship {note?, cantAfford: true} → files a request and sends the approved auto-reply.
 * No documents are ever asked for (report edge 15).
 */
export async function GET() {
  const user = await sessionUser();
  if (!user) return unauthorized();
  return relay(await backendJson(`/api/hardship/mine?userId=${user.id}`));
}

export async function POST(req: NextRequest) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as { note?: unknown; cantAfford?: unknown };
  if (body.cantAfford !== true) return jsonError(400, "Please tick the box to confirm.", "CHECKBOX_REQUIRED");
  const note = typeof body.note === "string" ? body.note.slice(0, 200) : null;
  const result = await backendJson("/api/hardship", json({ userId: user.id, note, cantAfford: true }));
  if (result.status === 201 && user.email) {
    await sendPlainEmail(user.email, "We received your request for a free pass", [HARDSHIP_AUTO_REPLY]).catch(() => false);
  }
  return result.status === 201 ? NextResponse.json({ ...(result.data as object), reply: HARDSHIP_AUTO_REPLY }, { status: 201 }) : relay(result);
}
