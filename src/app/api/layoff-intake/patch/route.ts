import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { backendFetch } from "@/lib/backendClient";

async function getUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions as any) as any;
  const userId = (session?.user as any)?.id;
  return userId && typeof userId === "string" ? userId : null;
}

// Fields a partial patch may never set: identity/metadata, and status
// (a profile prompt must not be able to null or downgrade the intake status).
const BLOCKED_KEYS = new Set(["id", "userId", "status", "createdAt", "updatedAt"]);

/**
 * Partial update of intake fields.
 *
 * Only non-null, allowed fields are forwarded. To stay safe regardless of
 * whether the backend POST merges or replaces, we read the current intake and
 * send it back with the patched fields overlaid, so unrelated fields and the
 * status are always preserved.
 */
export async function PATCH(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json({ error: "Expected an object" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (BLOCKED_KEYS.has(k) || v === null || v === undefined) continue;
    if (typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean") continue;
    patch[k] = v;
  }
  if (Object.keys(patch).length === 0) {
    return new NextResponse(null, { status: 200 });
  }

  try {
    const currentRes = await backendFetch("/api/layoff-intake", {
      headers: { "X-User-Id": userId },
    });
    let current: Record<string, unknown> = {};
    if (currentRes.status === 200) {
      current = (await currentRes.json()) ?? {};
    } else if (currentRes.status !== 204 && currentRes.status !== 404) {
      // Couldn't read the current intake: don't risk writing over it.
      return NextResponse.json({ error: "Failed to load intake" }, { status: 502 });
    }

    const merged: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(current)) {
      if (k === "id" || k === "userId" || k === "createdAt" || k === "updatedAt") continue;
      if (v !== null && v !== undefined) merged[k] = v;
    }
    Object.assign(merged, patch);

    const res = await backendFetch("/api/layoff-intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User-Id": userId,
      },
      body: JSON.stringify(merged),
    });

    if (!res.ok) {
      const errorText = await res.text();
      return new NextResponse(errorText, { status: res.status });
    }

    return new NextResponse(null, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Backend unavailable" }, { status: 502 });
  }
}
