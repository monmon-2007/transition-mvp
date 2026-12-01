/**
 * Approved copy from the verified-edges report (edges 8, 12 and 4). Use verbatim; the
 * backend records the consent text's version and hash (reminder/ConsentText.java holds the
 * same string), so change both together, with a new version.
 */

/** Edge 8: the consent checkbox, unchecked for free users. */
export const CONSENT_TEXT =
  "Email me reminders before my deadlines (up to one email a day, only on reminder days). Unsubscribe any time.";
export const CONSENT_VERSION = "2026-11-28";

/** Edge 12: under the calendar feed. The second sentence is shown only while email reminders are on. */
export const CALENDAR_NOTE_FIRST = "Changes can take up to a day to appear in Google Calendar or Outlook.";
export const CALENDAR_NOTE_SECOND = "If a date changes close to its deadline, we'll also email you.";

/** Edge 4: the one price string. */
export const PRICE_STRING = "$59 one-time (USD) · 90 days of access · no subscription, no auto-renew · 14-day full refund";

/** Personal mail providers; anything else might be a work address that closes after a layoff. */
export const PERSONAL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "yahoo.com", "ymail.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "pm.me", "gmx.com", "gmx.us",
  "fastmail.com", "hey.com", "zoho.com", "mail.com", "yandex.com", "tutanota.com", "duck.com",
  "comcast.net", "verizon.net", "att.net", "sbcglobal.net", "cox.net", "charter.net", "earthlink.net",
]);

export function looksLikeWorkAddress(email: string): boolean {
  const at = email.lastIndexOf("@");
  if (at < 0) return false;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return domain.includes(".") && !PERSONAL_DOMAINS.has(domain);
}
