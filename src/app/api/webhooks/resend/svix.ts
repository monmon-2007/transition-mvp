import { createHmac, timingSafeEqual } from "crypto";

/**
 * Resend signs webhooks with Svix: HMAC-SHA256 over "<svix-id>.<svix-timestamp>.<raw body>",
 * keyed with the base64 part of the "whsec_..." secret; the svix-signature header holds one
 * or more space-separated "v1,<base64 signature>" entries. Timestamps more than five minutes
 * away are rejected so a captured request can't be replayed later.
 */
export const TOLERANCE_SECONDS = 5 * 60;

export function signSvix(secret: string, id: string, timestamp: string, body: string): string {
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  return createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
}

export function verifySvix(
  secret: string | undefined,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  body: string,
  nowMs: number = Date.now(),
): boolean {
  const { id, timestamp, signature } = headers;
  if (!secret || !id || !timestamp || !signature) return false;
  const seconds = Number(timestamp);
  if (!Number.isInteger(seconds) || Math.abs(nowMs / 1000 - seconds) > TOLERANCE_SECONDS) return false;
  let expected: Buffer;
  try {
    expected = Buffer.from(signSvix(secret.trim(), id, timestamp, body));
  } catch {
    return false;
  }
  for (const entry of signature.trim().split(/\s+/)) {
    const [version, value] = entry.split(",", 2);
    if (version !== "v1" || !value) continue;
    const given = Buffer.from(value);
    if (given.length === expected.length && timingSafeEqual(given, expected)) return true;
  }
  return false;
}
