import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { sendRunwayReminderEmail, sendJobMatchEmail } from "@/lib/emails";

/**
 * Cron endpoint: Send drip emails to users based on account age.
 * Run daily. Sends:
 *   - Day 2: Runway calculator nudge
 *   - Day 4: the free job-search tools
 *
 * Protected by CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  // Fail closed: reject when CRON_SECRET is unset or doesn't match.
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Fetch users created 2 days ago (runway email) and 4 days ago (job-search tools email)
    const [day2Res, day4Res] = await Promise.all([
      backendFetch("/api/users/by-age?daysAgo=2"),
      backendFetch("/api/users/by-age?daysAgo=4"),
    ]);

    let sent = 0;

    if (day2Res.ok) {
      const users: Array<{ email: string; name: string }> = await day2Res.json();
      for (const u of users) {
        const ok = await sendRunwayReminderEmail(u.email, u.name || "");
        if (ok) sent++;
      }
    }

    if (day4Res.ok) {
      const users: Array<{ email: string; name: string }> = await day4Res.json();
      for (const u of users) {
        const ok = await sendJobMatchEmail(u.email, u.name || "");
        if (ok) sent++;
      }
    }

    return NextResponse.json({ sent, message: `Drip emails sent: ${sent}` });
  } catch (err) {
    console.error("Welcome drip cron error:", err);
    return NextResponse.json({ error: "Drip cron failed" }, { status: 500 });
  }
}
