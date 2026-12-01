import { forward, sessionUserId, unauthorized } from "../_lib/server";

/** "Send test reminder": the user's next dates in the real format, to their confirmed address. */
export async function POST() {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  return forward("/api/reminders/test", { method: "POST", userId, body: "{}" });
}
