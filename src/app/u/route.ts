import { backendFetch } from "@/lib/backendClient";
import { cleanToken, renderLinkPage } from "@/app/api/reminders/_lib/linkPages";
import { clientMeta } from "@/app/api/reminders/_lib/clientMeta";

/**
 * One-click unsubscribe for reminder email (List-Unsubscribe, RFC 8058). Scope: reminder
 * email only; the account and the plan are untouched.
 *
 * POST acts at once, without cookies or sign-in: mail apps send
 * "List-Unsubscribe=One-Click" (form-encoded or multipart) to the URL in the header, and
 * the confirm page's button posts here too. GET only shows that confirm page, so link
 * scanners that open email links can't unsubscribe anyone.
 */
const SETTINGS = "/app/settings/reminders";

export async function GET(req: Request) {
  const token = cleanToken(new URL(req.url).searchParams.get("t"));
  if (!token) return invalid();
  return renderLinkPage({
    title: "Stop reminder emails?",
    lines: [
      "This stops NovaPivots deadline reminder emails. Your plan and your account stay as they are.",
      "You can turn reminders back on in your settings any time.",
    ],
    form: { action: "/u", token, button: "Stop reminder emails" },
    links: [{ href: SETTINGS, label: "Keep my reminders" }],
  });
}

export async function POST(req: Request) {
  const raw = await req.text().catch(() => "");
  const form = new URLSearchParams(raw.slice(0, 4000));
  const oneClick =
    form.get("List-Unsubscribe") === "One-Click" || /name="List-Unsubscribe"\s*\r?\n\r?\n\s*One-Click/.test(raw.slice(0, 4000));
  const token = cleanToken(new URL(req.url).searchParams.get("t")) ?? cleanToken(form.get("t"));

  if (!token) return oneClick ? plain("Invalid link\n", 400) : invalid();

  let ok = false;
  let reachable = true;
  try {
    const res = await backendFetch("/api/reminders/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientMeta(req) },
      body: JSON.stringify({ token, method: oneClick ? "one_click_header" : "email_link" }),
      cache: "no-store",
    });
    ok = res.ok;
  } catch {
    reachable = false;
  }

  if (oneClick) {
    if (!reachable) return plain("Try again later\n", 503);
    return ok ? plain("Unsubscribed\n", 200) : plain("Invalid link\n", 400);
  }
  if (!reachable) {
    return renderLinkPage({ title: "Something went wrong", lines: ["Please try again in a few minutes."], status: 503 });
  }
  if (!ok) return invalid();
  return renderLinkPage({
    title: "You won't get reminder emails anymore",
    lines: ["Your plan and your account are unchanged. You can turn reminders back on in your settings any time."],
    links: [{ href: SETTINGS, label: "Reminder settings" }],
  });
}

function plain(text: string, status: number): Response {
  return new Response(text, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

function invalid(): Response {
  return renderLinkPage({
    title: "This link isn't valid",
    lines: ["It may be incomplete or too old. You can turn reminder emails off in your settings."],
    links: [{ href: SETTINGS, label: "Reminder settings" }],
    status: 400,
  });
}
