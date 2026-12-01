/**
 * The caller's IP and user agent, forwarded to the backend as X-Client-Ip and
 * X-Client-User-Agent and recorded with consent events. Kept free of server-only imports so
 * public routes (/u) can use it.
 */
const IP_LITERAL = /^[0-9a-fA-F:.]{2,45}$/;

export function clientMeta(req: Request): Record<string, string> {
  const forwarded = req.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || req.headers.get("x-real-ip")?.trim() || "";
  const ua = (req.headers.get("user-agent") ?? "").replace(/[^\x20-\x7E]/g, "").slice(0, 512);
  const out: Record<string, string> = {};
  if (IP_LITERAL.test(ip)) out["X-Client-Ip"] = ip;
  if (ua) out["X-Client-User-Agent"] = ua;
  return out;
}

