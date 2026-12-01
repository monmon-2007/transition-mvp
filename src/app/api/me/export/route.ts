import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";
import { computeDeadlines } from "@/lib/deadlines";
import { exportDeadline } from "@/lib/severance/exportDeadlines";
import { deadlineInputFromIntake } from "@/lib/deadlines/fromIntake";
import type { LayoffIntakeApiResponse } from "@/lib/api/layoffIntake";
import { jsonError, sessionUser, unauthorized } from "@/lib/severance/server";
import { frontendThirdParties } from "@/lib/severance/thirdParties";

export const maxDuration = 60;

/**
 * GET /api/me/export → "Download my data" ZIP (report edge 14), built by the backend.
 * Deadlines are worked out here from the intake saved in the account (inputs kept only in the
 * browser stay there). Free and unlimited; streamed so large uploads don't hit body limits.
 */
export async function GET() {
  const user = await sessionUser();
  if (!user) return unauthorized();

  let deadlines: ReturnType<typeof exportDeadline>[] = [];
  try {
    const res = await backendFetch("/api/layoff-intake", { headers: { "X-User-Id": user.id } });
    if (res.ok && res.status !== 204) {
      const intake = (await res.json()) as LayoffIntakeApiResponse;
      deadlines = computeDeadlines(deadlineInputFromIntake(intake)).map(exportDeadline);
    }
  } catch {
    // The export still goes out; deadlines.json is then empty.
  }

  let res: Response;
  try {
    res = await backendFetch("/api/me/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, deadlines, thirdParties: frontendThirdParties() }),
    });
  } catch {
    return jsonError(502, "The export service is unavailable. Please try again.", "BACKEND_UNAVAILABLE");
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status === 200 ? 502 : res.status });
  }
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(res.body, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="novapivots-data-${date}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
