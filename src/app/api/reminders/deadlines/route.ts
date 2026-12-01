import { NextRequest, NextResponse } from "next/server";
import { forward, readJson, sessionUserId, unauthorized } from "../_lib/server";
import { validateDeadlinePayload } from "@/app/app/settings/reminders/payload";

/**
 * The dates stored for reminders and the calendar feed.
 * PUT {deadlines: [{rule_id, title, due_date}]} replaces the whole set (rules left out are
 * deleted). Only a rule id, a generic title and a date ever leave the browser.
 */
export async function GET() {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  return forward("/api/reminders/deadlines", { userId });
}

export async function PUT(req: NextRequest) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  const body = await readJson(req);
  const deadlines = validateDeadlinePayload(body);
  if (!deadlines) return NextResponse.json({ error: "Invalid deadlines" }, { status: 400 });
  return forward("/api/reminders/deadlines", { method: "PUT", userId, body: JSON.stringify({ deadlines }) });
}
