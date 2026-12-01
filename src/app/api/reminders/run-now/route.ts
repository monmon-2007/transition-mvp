import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { forward } from "../_lib/server";

/**
 * Watchdog only: asks the backend for one dispatcher pass now (idempotent; runs never
 * overlap). The dispatcher itself runs every 15 minutes in Spring Boot; call this from an
 * external monitor only if the backend host can sleep. Needs Authorization: Bearer CRON_SECRET.
 */
export async function POST(req: NextRequest) {
  if (!isAuthorizedCron(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return forward("/api/internal/reminders/run-now", { method: "POST", body: "{}" });
}
