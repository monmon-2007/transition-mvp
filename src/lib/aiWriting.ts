import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";

/**
 * The monthly allowance for the free AI job-search tools: resume tailoring, cover letters and
 * skill suggestions. The backend keeps the count (AiWritingService), so it survives restarts and
 * can't be reset from the browser. The pass doesn't change it: these tools aren't part of it.
 */
export type AiWritingUse =
  | { ok: true; /** Gives the draft back. Call it when the AI request then fails. */ giveBack: () => Promise<void> }
  | { ok: false; response: NextResponse };

const UNAVAILABLE = "This isn't available right now. Please try again in a few minutes.";

function longDate(iso: unknown): string | null {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

/** The message shown once the month's drafts are used. */
export function limitMessage(limit: unknown, resetsOn: unknown): string {
  const used = typeof limit === "number" ? `You've used this month's ${limit} free AI drafts.` : "You've used this month's free AI drafts.";
  const day = longDate(resetsOn);
  return day ? `${used} You'll have more on ${day}.` : used;
}

/** Uses one draft. Fails closed: if the count can't be checked, nothing is sent to the AI. */
export async function takeAiDraft(userId: string): Promise<AiWritingUse> {
  const path = `/api/users/${encodeURIComponent(userId)}/ai-writing`;
  try {
    const res = await backendFetch(path, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { counted?: unknown; limit?: unknown; resetsOn?: unknown };
    if (res.ok) {
      return {
        ok: true,
        giveBack: async () => {
          if (data.counted !== true) return;
          await backendFetch(path, { method: "DELETE" }).catch(() => undefined);
        },
      };
    }
    if (res.status === 429) {
      return { ok: false, response: NextResponse.json({ error: limitMessage(data.limit, data.resetsOn), code: "MONTHLY_LIMIT" }, { status: 429 }) };
    }
    console.error(`AI writing allowance check failed: ${res.status}`);
  } catch (err) {
    console.error("AI writing allowance check failed:", err instanceof Error ? err.message : err);
  }
  return { ok: false, response: NextResponse.json({ error: UNAVAILABLE }, { status: 503 }) };
}
