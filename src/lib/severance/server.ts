/**
 * Server-only helpers shared by the W2 API routes: the signed-in user, a hashed client IP,
 * Cloudflare Turnstile verification and JSON proxying to the backend.
 */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { backendFetch } from "@/lib/backendClient";
import { parseUserId } from "@/lib/validateId";

export type SessionUser = { id: string; email: string | null; name: string | null };

/** The signed-in user with a well-formed backend id, or null. */
export async function sessionUser(): Promise<SessionUser | null> {
  // next-auth's types don't know our session shape; the session callback adds `id`.
  const session = (await getServerSession(authOptions as never)) as { user?: { id?: string; email?: string; name?: string } } | null;
  const id = parseUserId(session?.user?.id);
  if (!id) return null;
  return { id, email: session?.user?.email ?? null, name: session?.user?.name ?? null };
}

export function jsonError(status: number, error: string, code?: string) {
  return NextResponse.json(code ? { error, code } : { error }, { status });
}

export const unauthorized = () => jsonError(401, "Please sign in.", "UNAUTHORIZED");

/** The client's IP as Vercel reports it (first x-forwarded-for hop), or null. */
export function clientIp(req: NextRequest): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  const ip = (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip") ?? "").trim();
  return ip || null;
}

/** Salted SHA-256 of the client IP. The raw IP never reaches the backend or its logs. */
export function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  const salt = process.env.IP_HASH_SALT || process.env.INTERNAL_API_SECRET || "";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

// ---------------------------------------------------------------------------------------
// Cloudflare Turnstile

export function turnstileSiteKey(): string | null {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null;
}

/** True when both keys are set. Without them uploads are off in production. */
export function turnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

/** Local development may skip the check when no keys are set; production never does. */
export function turnstileRequired(): boolean {
  return turnstileConfigured() || process.env.NODE_ENV === "production";
}

export type TurnstileResult = { ok: true } | { ok: false; code: "TURNSTILE_NOT_CONFIGURED" | "TURNSTILE_FAILED" };

export async function verifyTurnstile(token: unknown, ip: string | null): Promise<TurnstileResult> {
  if (!turnstileConfigured()) {
    if (process.env.NODE_ENV === "production") return { ok: false, code: "TURNSTILE_NOT_CONFIGURED" };
    console.warn("[turnstile] keys not set; skipping the bot check in development");
    return { ok: true };
  }
  if (typeof token !== "string" || token.length < 10 || token.length > 4096) return { ok: false, code: "TURNSTILE_FAILED" };
  try {
    const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean; "error-codes"?: unknown };
    if (data.success === true) return { ok: true };
    const codes = Array.isArray(data["error-codes"]) ? data["error-codes"].map(String) : [];
    // Codes only: never log the token or the secret.
    console.error("[turnstile] check refused:", codes.join(", ") || `HTTP ${res.status}`);
    // A wrong secret is our problem, not the visitor's: say uploads are off instead of blaming them.
    if (codes.includes("invalid-input-secret") || codes.includes("missing-input-secret")) {
      return { ok: false, code: "TURNSTILE_NOT_CONFIGURED" };
    }
    return { ok: false, code: "TURNSTILE_FAILED" };
  } catch {
    return { ok: false, code: "TURNSTILE_FAILED" };
  }
}

// ---------------------------------------------------------------------------------------
// Backend proxying

/** Calls the backend and returns its JSON (or null) with the status, mapping network errors to 502. */
export async function backendJson(path: string, init: RequestInit & { headers?: Record<string, string> } = {}) {
  try {
    const res = await backendFetch(path, init);
    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }
    return { status: res.status, data };
  } catch {
    return { status: 502, data: { error: "The service is unavailable. Please try again.", code: "BACKEND_UNAVAILABLE" } };
  }
}

/** Forwards a backend JSON response to the browser (204 stays empty). */
export function relay(result: { status: number; data: unknown }) {
  if (result.status === 204) return new NextResponse(null, { status: 204 });
  return NextResponse.json(result.data ?? {}, { status: result.status });
}

export const json = (body: unknown) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/** Validates a UUID route parameter. */
export function uuidParam(raw: string | undefined): string | null {
  return raw && /^[0-9a-fA-F-]{36}$/.test(raw) ? raw.toLowerCase() : null;
}
