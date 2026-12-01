import { NextRequest, NextResponse } from "next/server";
import {
  backendJson, clientIp, hashIp, jsonError, relay, sessionUser, turnstileConfigured, turnstileRequired,
  turnstileSiteKey, unauthorized, verifyTurnstile,
} from "@/lib/severance/server";

/**
 * GET  /api/previews → {config, eligibility, previews} for the signed-in user.
 * POST /api/previews {fileName, size, consentVersion, consent, turnstileToken} → {previewId, chunkBytes, chunkCount}
 *
 * The bot check (Cloudflare Turnstile) and the consent checkbox are enforced here before the
 * backend sees the request; the backend enforces one free preview per verified account, three
 * per IP per day (on a salted IP hash) and the daily AI spend limit.
 */
export async function GET(req: NextRequest) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const ipHash = hashIp(clientIp(req));
  const [config, eligibility, list] = await Promise.all([
    backendJson("/api/previews/config"),
    backendJson(`/api/previews/eligibility?userId=${user.id}${ipHash ? `&ipHash=${ipHash}` : ""}`),
    backendJson(`/api/previews?userId=${user.id}`),
  ]);
  if (config.status !== 200) return relay(config);
  const cfg = config.data as Record<string, unknown>;
  const turnstileMissing = turnstileRequired() && !turnstileConfigured();
  return NextResponse.json(
    {
      config: {
        ...cfg,
        enabled: cfg.enabled === true && !turnstileMissing,
        disabledReason: turnstileMissing ? "TURNSTILE_NOT_CONFIGURED" : cfg.disabledReason ?? null,
        turnstileSiteKey: turnstileSiteKey(),
      },
      eligibility: eligibility.status === 200 ? eligibility.data : null,
      previews: list.status === 200 ? (list.data as { previews?: unknown[] }).previews ?? [] : [],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "Invalid request.", "BAD_REQUEST");
  if (body.consent !== true) return jsonError(400, "Please agree to how we process your agreement.", "CONSENT_REQUIRED");

  const ip = clientIp(req);
  const check = await verifyTurnstile(body.turnstileToken, ip);
  if (!check.ok) {
    return check.code === "TURNSTILE_NOT_CONFIGURED"
      ? jsonError(503, "Uploads are turned off right now.", check.code)
      : jsonError(403, "We couldn't confirm you're a person. Please try the check again.", check.code);
  }

  const result = await backendJson("/api/previews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: user.id,
      fileName: typeof body.fileName === "string" ? body.fileName.slice(0, 255) : "agreement",
      size: typeof body.size === "number" ? body.size : -1,
      consentVersion: typeof body.consentVersion === "string" ? body.consentVersion : null,
      consent: true,
      ipHash: hashIp(ip),
    }),
  });
  return relay(result);
}
