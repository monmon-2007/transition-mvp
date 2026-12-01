import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { backendFetch } from "@/lib/backendClient";
import { parseUserId } from "@/lib/validateId";

/**
 * Server-only helpers for the reminder routes. The backend sits behind its shared-secret
 * filter, so every call goes through backendFetch (which adds X-Internal-Secret); the
 * signed-in user's id travels in X-User-Id and never comes from the browser.
 */

export async function sessionUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: unknown } | undefined)?.id;
  return typeof id === "string" ? parseUserId(id) : null;
}

export { clientMeta } from "./clientMeta";

type ForwardInit = {
  method?: string;
  userId?: string | null;
  body?: string;
  headers?: Record<string, string>;
};

/** Calls the backend and relays its JSON answer; backend errors become 502. */
export async function forward(path: string, init: ForwardInit = {}): Promise<NextResponse> {
  const headers: Record<string, string> = { ...(init.headers ?? {}) };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.userId) headers["X-User-Id"] = init.userId;
  try {
    const res = await backendFetch(path, { method: init.method ?? "GET", headers, body: init.body, cache: "no-store" });
    const text = await res.text();
    if (res.status >= 500) {
      console.error(`Reminder backend ${path} failed with ${res.status}`);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 502 });
    }
    return new NextResponse(text || null, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error(`Reminder backend ${path} unreachable:`, (err as Error)?.message ?? err);
    return NextResponse.json({ error: "Unable to reach the server. Please try again." }, { status: 502 });
  }
}

export function unauthorized(): NextResponse {
  return NextResponse.json({ error: "Please sign in" }, { status: 401 });
}

/** Reads a JSON body, or null when it isn't valid JSON. */
export async function readJson(req: Request): Promise<unknown | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

/** Public site URL for links we hand out (calendar feed), falling back to this request's origin. */
export function siteUrl(req: Request): string {
  const configured = process.env.APP_URL?.replace(/\/$/, "");
  if (configured) return configured;
  return new URL(req.url).origin;
}
