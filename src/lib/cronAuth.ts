import { timingSafeEqual } from "crypto";

/**
 * Returns true only when CRON_SECRET is configured and the request carries
 * `Authorization: Bearer <CRON_SECRET>`. Fails closed when the secret is unset.
 */
export function isAuthorizedCron(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${cronSecret}`);
  const actual = Buffer.from(header);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
