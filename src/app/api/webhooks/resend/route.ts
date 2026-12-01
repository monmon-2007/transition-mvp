import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";
import { verifySvix } from "./svix";

/**
 * Resend webhook (bounces and spam complaints). Checks the Svix signature with
 * RESEND_WEBHOOK_SECRET, then forwards the raw event to the backend, which suppresses the
 * address and marks the message. Fails closed: without the secret nothing is accepted.
 * Register https://{host}/api/webhooks/resend in Resend for email.bounced and email.complained.
 */
export async function POST(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    console.error("RESEND_WEBHOOK_SECRET is not set; rejecting Resend webhook");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }
  const body = await req.text();
  if (body.length > 256 * 1024) return NextResponse.json({ error: "Too large" }, { status: 413 });
  const headers = {
    id: req.headers.get("svix-id"),
    timestamp: req.headers.get("svix-timestamp"),
    signature: req.headers.get("svix-signature"),
  };
  if (!verifySvix(secret, headers, body)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  try {
    const res = await backendFetch("/api/webhooks/resend", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "svix-id": headers.id!,
        "svix-timestamp": headers.timestamp!,
        "svix-signature": headers.signature!,
      },
      body,
      cache: "no-store",
    });
    if (res.status >= 500) return NextResponse.json({ error: "Retry later" }, { status: 503 });
    if (res.status === 401) {
      // The backend checks the signature too when it has RESEND_WEBHOOK_SECRET: the two secrets differ.
      console.error("Backend rejected a Resend webhook signature: RESEND_WEBHOOK_SECRET differs between Next.js and the backend");
      return NextResponse.json({ error: "Retry later" }, { status: 503 });
    }
    // 4xx from the backend means a malformed event: acknowledge it so Resend stops retrying.
    return NextResponse.json({ ok: res.ok }, { status: res.ok ? 200 : 202 });
  } catch {
    // Resend retries on non-2xx, so a temporarily unreachable backend loses nothing.
    return NextResponse.json({ error: "Retry later" }, { status: 503 });
  }
}
