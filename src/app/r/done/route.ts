import { backendFetch } from "@/lib/backendClient";
import { cleanToken, formBody, renderLinkPage } from "@/app/api/reminders/_lib/linkPages";

/**
 * "Mark as done" from a reminder email. GET shows which deadline the link is for and a
 * button; POST cancels that deadline's remaining reminders. The date stays in the plan.
 */
const DEADLINES = "/app/deadlines";

type Preview = { valid?: boolean; title?: string; dueDate?: string; done?: boolean; missing?: boolean };

export async function GET(req: Request) {
  const token = cleanToken(new URL(req.url).searchParams.get("t"));
  if (!token) return invalid();
  let preview: Preview | null = null;
  try {
    const res = await backendFetch("/api/reminders/link-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, purpose: "done" }),
      cache: "no-store",
    });
    preview = res.ok ? ((await res.json()) as Preview) : null;
  } catch {
    return renderLinkPage({ title: "Something went wrong", lines: ["Please try the link again in a few minutes."], status: 502 });
  }
  if (!preview?.valid) return invalid();
  if (preview.missing) {
    return renderLinkPage({
      title: "This date isn't in your reminders anymore",
      lines: ["It may have changed or been removed from your plan. No more reminders will be sent for it."],
      links: [{ href: DEADLINES, label: "Open your deadlines" }],
    });
  }
  const title = preview.title ?? "this deadline";
  if (preview.done) {
    return renderLinkPage({
      title: "Already marked as done",
      lines: [`We won't send more reminders for "${title}".`],
      links: [{ href: DEADLINES, label: "Open your deadlines" }],
    });
  }
  return renderLinkPage({
    title: `Mark "${title}" as done?`,
    lines: ["Reminders for this deadline will stop. The date stays in your plan."],
    form: { action: "/r/done", token, button: "Mark as done" },
    links: [{ href: DEADLINES, label: "Open your deadlines" }],
  });
}

export async function POST(req: Request) {
  const form = await formBody(req);
  const token = cleanToken(new URL(req.url).searchParams.get("t")) ?? cleanToken(form?.get("t"));
  if (!token) return invalid();
  try {
    const res = await backendFetch("/api/reminders/done", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as { title?: string } | null;
    if (res.ok) {
      return renderLinkPage({
        title: "Marked as done",
        lines: [data?.title ? `We won't send more reminders for "${data.title}".` : "We won't send more reminders for this deadline."],
        links: [{ href: DEADLINES, label: "Open your deadlines" }],
      });
    }
    if (res.status === 404) {
      return renderLinkPage({
        title: "This date isn't in your reminders anymore",
        lines: ["It may have changed or been removed from your plan. No more reminders will be sent for it."],
        links: [{ href: DEADLINES, label: "Open your deadlines" }],
      });
    }
    return invalid();
  } catch {
    return renderLinkPage({ title: "Something went wrong", lines: ["Please try again in a few minutes."], status: 502 });
  }
}

function invalid(): Response {
  return renderLinkPage({
    title: "This link isn't valid",
    lines: ["It may be incomplete or too old. You can mark deadlines as done in your reminder settings."],
    links: [{ href: "/app/settings/reminders", label: "Reminder settings" }],
    status: 400,
  });
}
