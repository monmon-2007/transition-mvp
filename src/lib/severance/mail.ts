/**
 * Plain transactional email for W2 (deletion confirmation, hardship auto-reply, refund
 * problems), sent through the shared Resend sender in src/lib/emails.ts.
 */
import { sendEmail } from "@/lib/emails";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function plainEmailHtml(paragraphs: string[]): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#1f2937;">${escapeHtml(p)}</p>`).join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;"><div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:28px;">${body}<p style="margin:18px 0 0;font-size:12px;color:#6b7280;">NovaPivots</p></div></body></html>`;
}

export function sendPlainEmail(to: string, subject: string, paragraphs: string[]): Promise<boolean> {
  return sendEmail(to, subject, plainEmailHtml(paragraphs), paragraphs.join("\n\n"));
}

/** The founder's inbox for operational alerts: FOUNDER_EMAIL, else the first ADMIN_EMAILS entry. */
export function founderEmail(): string | null {
  const direct = process.env.FOUNDER_EMAIL?.trim();
  if (direct) return direct;
  const first = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).find(Boolean);
  return first ?? null;
}
