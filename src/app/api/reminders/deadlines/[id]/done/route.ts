import { NextRequest, NextResponse } from "next/server";
import { forward, readJson, sessionUserId, unauthorized } from "../../../_lib/server";
import { parsePositiveIntId } from "@/lib/validateId";

/** POST {done: true|false}: marks a stored deadline done (its reminders stop) or not done. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  const id = parsePositiveIntId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const body = await readJson(req);
  const done = (body as { done?: unknown } | null)?.done;
  if (typeof done !== "boolean") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  return forward(`/api/reminders/deadlines/${id}/done`, { method: "POST", userId, body: JSON.stringify({ done }) });
}
