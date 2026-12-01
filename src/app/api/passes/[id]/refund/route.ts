import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";
import { fetchPassInternal, publicPass } from "@/lib/pass";
import { RECEIPT_NOTE } from "@/lib/pricing";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { jsonError, sessionUser, unauthorized, uuidParam } from "@/lib/severance/server";

/**
 * POST /api/passes/{passId}/refund — the one-click, no-questions refund (report edge 4).
 * Checks ownership and the 14-day window, refunds the PaymentIntent in full with idempotency
 * key refund-{passId}, then revokes the pass at once (the refund webhooks repeat this
 * harmlessly). The raw agreement is then scheduled for deletion within 7 days.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const passId = uuidParam((await params).id);
  if (!passId) return jsonError(400, "Invalid pass.", "BAD_REQUEST");
  if (!isStripeConfigured()) return jsonError(503, "Refunds aren't available right now. Email us and we'll refund you.", "REFUNDS_DISABLED");

  const pass = await fetchPassInternal(user.id);
  if (pass.passId !== passId) return jsonError(404, "Pass not found.", "NOT_FOUND");
  if (!pass.refundEligible || !pass.paymentIntentId) {
    return jsonError(409, "This pass is outside the 14-day refund window or wasn't a card payment. Contact us and we'll look at it.", "NOT_ELIGIBLE");
  }

  let refundId: string;
  let refundStatus: string | null;
  try {
    const refund = await getStripe().refunds.create(
      { payment_intent: pass.paymentIntentId, reason: "requested_by_customer", metadata: { userId: user.id, passId, kind: "self_serve" } },
      { idempotencyKey: `refund-${passId}` },
    );
    refundId = refund.id;
    refundStatus = refund.status;
  } catch (err) {
    console.error("Refund failed:", err);
    return jsonError(502, "We couldn't start the refund. Please try again, or contact us and we'll do it by hand.", "REFUND_FAILED");
  }

  try {
    const res = await backendFetch(`/api/users/${user.id}/pass/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "refunded", paymentIntentId: pass.paymentIntentId }),
    });
    if (!res.ok) console.error("Pass revoke after refund failed:", res.status); // the refund webhooks retry it
  } catch (err) {
    console.error("Pass revoke after refund failed:", err);
  }

  const updated = await fetchPassInternal(user.id);
  return NextResponse.json({ ok: true, refundId, refundStatus, note: RECEIPT_NOTE, pass: publicPass(updated) });
}
