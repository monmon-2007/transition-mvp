import { sessionUser, type SessionUser } from "./server";

/** Founder-only tools (hardship decisions, testimonial edits) are allowed for these emails. */
export function adminEmails(env: string | undefined = process.env.ADMIN_EMAILS): Set<string> {
  return new Set((env ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
}

export function isAdminEmail(email: string | null | undefined, env?: string): boolean {
  return !!email && adminEmails(env).has(email.trim().toLowerCase());
}

/** The signed-in admin, or null (also null when ADMIN_EMAILS is empty). */
export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await sessionUser();
  return user && isAdminEmail(user.email) ? user : null;
}
