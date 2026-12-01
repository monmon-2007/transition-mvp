import { NextResponse } from "next/server";
import { fetchPass } from "@/lib/pass";
import { sessionUser, unauthorized } from "@/lib/severance/server";
import { isStripeConfigured } from "@/lib/stripe";

/** GET /api/passes → the signed-in user's Transition Pass (no payment ids) and whether checkout is on. */
export async function GET() {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const pass = await fetchPass(user.id);
  return NextResponse.json({ pass, checkoutEnabled: isStripeConfigured() }, { headers: { "Cache-Control": "no-store" } });
}
