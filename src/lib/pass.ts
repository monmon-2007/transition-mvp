import { backendFetch } from "@/lib/backendClient";

/**
 * The Transition Pass as the browser may see it (no payment ids).
 * status: none | active | expired | refunded | disputed | revoked.
 */
export type PassInfo = {
  active: boolean;
  /** End of the pass (ISO instant); kept as `expiresAt` for older callers. */
  expiresAt: string | null;
  passId: string | null;
  status: string;
  source: string | null;
  startsAt: string | null;
  endsAt: string | null;
  refundEligible: boolean;
  refundWindowEndsAt: string | null;
  refundedAt: string | null;
  amountCents: number | null;
  currency: string | null;
};

/** Server-only fields the refund route needs; never sent to the browser. */
export type PassInfoInternal = PassInfo & { paymentIntentId: string | null };

export const NO_PASS: PassInfo = {
  active: false,
  expiresAt: null,
  passId: null,
  status: "none",
  source: null,
  startsAt: null,
  endsAt: null,
  refundEligible: false,
  refundWindowEndsAt: null,
  refundedAt: null,
  amountCents: null,
  currency: null,
};

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

/** Parses the backend's GET /api/users/{id}/pass body. */
export function parsePass(data: Record<string, unknown> | null | undefined): PassInfoInternal {
  if (!data) return { ...NO_PASS, paymentIntentId: null };
  return {
    active: data.active === true,
    expiresAt: str(data.expiresAt),
    passId: str(data.passId),
    status: str(data.status) ?? "none",
    source: str(data.source),
    startsAt: str(data.startsAt),
    endsAt: str(data.endsAt) ?? str(data.expiresAt),
    refundEligible: data.refundEligible === true,
    refundWindowEndsAt: str(data.refundWindowEndsAt),
    refundedAt: str(data.refundedAt),
    amountCents: typeof data.amountCents === "number" ? data.amountCents : null,
    currency: str(data.currency),
    paymentIntentId: str(data.paymentIntentId),
  };
}

/** Strips server-only fields. */
export function publicPass(pass: PassInfoInternal): PassInfo {
  const { paymentIntentId: _omit, ...rest } = pass;
  void _omit;
  return rest;
}

/** Server-only: the user's pass including the payment intent. Fails closed (no pass). */
export async function fetchPassInternal(userId: string): Promise<PassInfoInternal> {
  try {
    const res = await backendFetch(`/api/users/${encodeURIComponent(userId)}/pass`);
    if (!res.ok) return { ...NO_PASS, paymentIntentId: null };
    return parsePass(await res.json());
  } catch {
    return { ...NO_PASS, paymentIntentId: null };
  }
}

/** Server-only: the user's Transition Pass status from the backend. Fails closed. */
export async function fetchPass(userId: string): Promise<PassInfo> {
  return publicPass(await fetchPassInternal(userId));
}

/** Whole days left in the refund window (0 on the last day), or null when not eligible. */
export function refundDaysLeft(pass: PassInfo, now: Date = new Date()): number | null {
  if (!pass.refundEligible || !pass.refundWindowEndsAt) return null;
  const ms = new Date(pass.refundWindowEndsAt).getTime() - now.getTime();
  return ms <= 0 ? null : Math.floor(ms / 86_400_000);
}
