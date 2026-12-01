import { backendJson, relay, sessionUser, unauthorized } from "@/lib/severance/server";

/** GET /api/testimonials/mine → what the signed-in user has written, with consent and approval state. */
export async function GET() {
  const user = await sessionUser();
  if (!user) return unauthorized();
  return relay(await backendJson(`/api/testimonials/mine?userId=${user.id}`));
}
