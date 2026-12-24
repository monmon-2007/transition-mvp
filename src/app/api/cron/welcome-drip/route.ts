import { NextRequest, NextResponse } from "next/server";
import { cleanToken } from "@/app/api/reminders/_lib/linkPages";
import { backendFetch } from "@/lib/backendClient";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { sendRunwayReminderEmail, sendJobMatchEmail } from "@/lib/emails";

type Recipient = { email: string; name: string; unsubscribeToken?: string };

async function sendAll(
  res: Response,
  send: (email: string, name: string, unsubscribeToken: string) => Promise<boolean>,
): Promise<number> {
  if (!res.ok) {
    console.error("Welcome drip: couldn't load recipients:", res.status);
    return 0;
  }
  let sent = 0;
  for (const u of (await res.json()) as Recipient[]) {
    const token = cleanToken(u.unsubscribeToken);
    if (!token) {
      console.error("Welcome drip: skipped a recipient without an unsubscribe token");
      continue;
    }
    if (await send(u.email, u.name || "", token)) sent++;
  }
  return sent;
}

/**
 * Cron endpoint: Send drip emails to users based on account age.
 * Run daily. Sends:
 *   - Day 2: Runway calculator nudge
 *   - Day 4: the free job-search tools
 *
 * The backend leaves out anyone who unsubscribed or whose address bounced, and gives each
 * person a signed unsubscribe token. Without a token nothing is sent.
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

    const sent = (await sendAll(day2Res, sendRunwayReminderEmail)) + (await sendAll(day4Res, sendJobMatchEmail));

    return NextResponse.json({ sent, message: `Drip emails sent: ${sent}` });
  } catch (err) {
    console.error("Welcome drip cron error:", err);
    return NextResponse.json({ error: "Drip cron failed" }, { status: 500 });
  }
}
