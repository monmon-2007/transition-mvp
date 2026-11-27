/**
 * Local development without an email provider: when RESEND_API_KEY is unset and the app
 * isn't running in production, print the link that would have been emailed to the server
 * log so sign-up and password reset can still be tested. Never active in production.
 */
export function logDevEmailLink(kind: string, email: string, url: string): boolean {
  if (process.env.RESEND_API_KEY || process.env.NODE_ENV === "production") return false;
  console.log(`\n[dev email] ${kind} for ${email}\n  ${url}\n`);
  return true;
}
