import { NextRequest } from "next/server";
import { backendJson, json, jsonError, relay, sessionUser, unauthorized, uuidParam } from "@/lib/severance/server";

export const maxDuration = 60;

/**
 * POST /api/locator/{previewId} {topic} or {query} → "Find in my agreement" results: the user's
 * own words with section and page (exact substrings only), the deflection for legal questions,
 * or the honest no-match. Pass holders only (402 otherwise).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ previewId: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const previewId = uuidParam((await params).previewId);
  if (!previewId) return jsonError(400, "Invalid agreement.", "BAD_REQUEST");
  const body = (await req.json().catch(() => ({}))) as { topic?: unknown; query?: unknown };
  const topic = typeof body.topic === "string" && /^[a-z_]{2,40}$/.test(body.topic) ? body.topic : null;
  const query = typeof body.query === "string" ? body.query.slice(0, 120) : null;
  if (!topic && !query?.trim()) return jsonError(400, "Pick a topic or type a word or phrase.", "EMPTY_QUERY");
  return relay(await backendJson(`/api/locator/${previewId}/search`, json({ userId: user.id, topic, query })));
}
