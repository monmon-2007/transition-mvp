import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";
import { clientMeta, forward, sessionUserId, siteUrl, unauthorized } from "../_lib/server";

/**
 * The live calendar feed (a Transition Pass perk).
 * GET: status. POST: create the link, or reset it (the old one stops working); the link is
 * returned once and never stored in readable form. DELETE: turn the feed off.
 */
export async function GET() {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  return forward("/api/calendar/status", { userId });
}

export async function POST(req: NextRequest) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  try {
    const res = await backendFetch("/api/calendar/token", {
      method: "POST",
      headers: { "X-User-Id": userId, ...clientMeta(req) },
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as { token?: string; createdAt?: string; code?: string; error?: string } | null;
    if (res.status === 403) {
      return NextResponse.json({ error: data?.error ?? "The live calendar feed is part of the Transition Pass", code: "PASS_REQUIRED" }, { status: 403 });
    }
    if (!res.ok || !data?.token || !/^[A-Za-z0-9_-]{20,64}$/.test(data.token)) {
      return NextResponse.json({ error: "Couldn't create the calendar link. Please try again." }, { status: 502 });
    }
    const base = new URL(siteUrl(req));
    const path = `/cal/${data.token}.ics`;
    return NextResponse.json(
      {
        createdAt: data.createdAt ?? null,
        httpsUrl: `${base.origin}${path}`,
        webcalUrl: `webcal://${base.host}${path}`,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to reach the server. Please try again." }, { status: 502 });
  }
}

export async function DELETE(req: NextRequest) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  return forward("/api/calendar/token", { method: "DELETE", userId, headers: clientMeta(req) });
}
