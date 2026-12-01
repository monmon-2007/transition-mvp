import { NextRequest, NextResponse } from "next/server";
import { backendJson, json, jsonError, sessionUser, unauthorized } from "@/lib/severance/server";
import { DELETION_CONFIRMATION } from "@/lib/severance/copy";
import { sendPlainEmail } from "@/lib/severance/mail";

/**
 * POST /api/me/delete {confirm: "DELETE"} → "delete everything" (report edge 14). The backend
 * deletes in one transaction; this route then sends the approved confirmation email. The page
 * offers the refund first when the pass is inside 14 days, and signs the browser out after.
 */
export async function POST(req: NextRequest) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as { confirm?: unknown };
  if (body.confirm !== "DELETE") return jsonError(400, "Type DELETE to confirm.", "CONFIRMATION_REQUIRED");

  const result = await backendJson("/api/me/delete", json({ userId: user.id, confirm: "DELETE" }));
  if (result.status !== 200) return NextResponse.json(result.data ?? {}, { status: result.status });
  const data = result.data as { email?: string; deletionId?: string };
  const to = data.email ?? user.email;
  if (to) {
    await sendPlainEmail(to, "Your NovaPivots account is deleted", [DELETION_CONFIRMATION]).catch(() => false);
  }
  return NextResponse.json({ deleted: true, deletionId: data.deletionId ?? null, message: DELETION_CONFIRMATION });
}
