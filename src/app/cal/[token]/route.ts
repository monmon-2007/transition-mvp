import { backendFetch } from "@/lib/backendClient";

/**
 * Public URL of the live calendar feed: webcal://{host}/cal/{token}.ics. The backend serves
 * the feed behind its shared-secret filter; this route adds the secret and relays it.
 * Unknown or revoked tokens get 404. Best-effort per-IP limit here (per instance); the
 * backend also limits per token.
 */
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;
const WINDOW_MS = 10 * 60 * 1000;
const PER_IP = 60;
const hits = new Map<string, number[]>();

function allow(ip: string, now: number): boolean {
  if (hits.size > 10_000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => t > now - WINDOW_MS);
  if (recent.length >= PER_IP) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

function text(body: string, status: number, extra: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "no-store", ...extra },
  });
}

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const raw = (await params).token ?? "";
  const token = raw.endsWith(".ics") ? raw.slice(0, -4) : raw;
  if (!TOKEN.test(token)) return text("Not found\n", 404);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  if (!allow(ip, Date.now())) return text("Too many requests\n", 429, { "Retry-After": "600" });

  let res: Response;
  try {
    res = await backendFetch(`/api/calendar/${token}.ics`, { cache: "no-store" });
  } catch {
    return text("Calendar temporarily unavailable\n", 503, { "Retry-After": "900" });
  }
  if (res.status === 404) return text("Not found\n", 404);
  if (res.status === 429) return text("Too many requests\n", 429, { "Retry-After": "600" });
  if (!res.ok) return text("Calendar temporarily unavailable\n", 503, { "Retry-After": "900" });

  return new Response(await res.text(), {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "private, max-age=900",
      "X-Robots-Tag": "noindex",
      "Content-Disposition": 'inline; filename="novapivots-deadlines.ics"',
      "Referrer-Policy": "no-referrer",
    },
  });
}

/** Some calendar apps check the feed with HEAD first. */
export async function HEAD(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const res = await GET(req, ctx);
  return new Response(null, { status: res.status, headers: res.headers });
}
