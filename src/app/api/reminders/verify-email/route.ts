import { backendFetch } from "@/lib/backendClient";
import { formBody, renderLinkPage, tokenFrom } from "../_lib/linkPages";

/**
 * The link in the "confirm your email" message (double opt-in). GET shows a button; only
 * the POST confirms, so a mail scanner opening the link can't confirm for the user.
 */
const PATH = "/api/reminders/verify-email";
const SETTINGS = "/app/settings/reminders";

export async function GET(req: Request) {
  const token = await tokenFrom(req, null);
  if (!token) return invalid();
  return renderLinkPage({
    title: "Confirm your email for reminders",
    lines: ["Confirm this address to get NovaPivots deadline reminders. They arrive at 9:00 in your time zone, only on reminder days."],
    form: { action: PATH, token, button: "Confirm my email address" },
  });
}

export async function POST(req: Request) {
  const token = await tokenFrom(req, await formBody(req));
  if (!token) return invalid();
  try {
    const res = await backendFetch("/api/reminders/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      cache: "no-store",
    });
    if (res.ok) {
      return renderLinkPage({
        title: "Your email is confirmed",
        lines: ["Reminders will arrive at this address before your deadlines, at 9:00 in your time zone, only on reminder days."],
        links: [{ href: SETTINGS, label: "Reminder settings" }],
      });
    }
    if (res.status === 409) {
      return renderLinkPage({
        title: "This link is for an old address",
        lines: ["Your reminder address has changed since this email was sent. Open your settings to send a new confirmation link."],
        links: [{ href: SETTINGS, label: "Reminder settings" }],
        status: 409,
      });
    }
    return invalid();
  } catch {
    return renderLinkPage({ title: "Something went wrong", lines: ["Please try the link again in a few minutes."], status: 502 });
  }
}

function invalid() {
  return renderLinkPage({
    title: "This link has expired",
    lines: ["Confirmation links work for 3 days. Open your settings to send a new one."],
    links: [{ href: SETTINGS, label: "Reminder settings" }],
    status: 400,
  });
}
