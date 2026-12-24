import { useSyncExternalStore } from "react";

const CONSENT_KEY = "novapivots:cookie-consent";
/** Fired on window when the visitor accepts or declines. */
const CONSENT_EVENT = "novapivots:cookie-consent-change";
/** Fired on window to show the banner again, so a visitor can change their choice. */
const REOPEN_EVENT = "novapivots:cookie-choices-open";

export type CookieConsentChoice = "accepted" | "declined";

export function readCookieConsent(): CookieConsentChoice | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "accepted" || value === "declined" ? value : null;
  } catch {
    return null;
  }
}

export function saveCookieConsent(choice: CookieConsentChoice) {
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // Storage is blocked: analytics cookies stay off.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function openCookieChoices() {
  window.dispatchEvent(new Event(REOPEN_EVENT));
}

export function onCookieChoicesOpen(show: () => void): () => void {
  window.addEventListener(REOPEN_EVENT, show);
  return () => window.removeEventListener(REOPEN_EVENT, show);
}

export function hasAnalyticsConsent(): boolean {
  return readCookieConsent() === "accepted";
}

function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** True once the visitor accepts analytics cookies; updates without a page reload. */
export function useAnalyticsConsent(): boolean {
  return useSyncExternalStore(subscribe, hasAnalyticsConsent, () => false);
}
