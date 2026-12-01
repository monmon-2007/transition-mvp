import { NextRequest, NextResponse } from "next/server";
import { clientMeta, forward, readJson, sessionUserId, unauthorized } from "../_lib/server";

/**
 * Reminder settings for the signed-in user.
 * GET ?tz=America/Chicago (the browser's time zone, used only as a default).
 * PUT {emailReminders, reminderEmail, timezone, consentTextVersion, resendConfirmation}.
 */
export async function GET(req: NextRequest) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  const tz = req.nextUrl.searchParams.get("tz");
  const query = tz && /^[A-Za-z0-9_+\-/]{1,64}$/.test(tz) ? `?tz=${encodeURIComponent(tz)}` : "";
  return forward(`/api/reminders/settings${query}`, { userId });
}

export async function PUT(req: NextRequest) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  const body = await readJson(req);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  if (typeof b.emailReminders !== "boolean") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);
  const payload = {
    emailReminders: b.emailReminders,
    reminderEmail: str(b.reminderEmail, 320),
    timezone: str(b.timezone, 64),
    consentTextVersion: str(b.consentTextVersion, 20),
    resendConfirmation: b.resendConfirmation === true,
  };
  return forward("/api/reminders/settings", {
    method: "PUT",
    userId,
    body: JSON.stringify(payload),
    headers: clientMeta(req),
  });
}
