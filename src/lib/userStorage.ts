/**
 * Helpers for browser storage that holds user-specific data.
 *
 * - `userScopedKey` namespaces a key by user id so one person's draft is never
 *   shown to (or saved as) another person who signs in on the same browser.
 * - `clearUserLocalStorage` removes every user-scoped entry on sign-out.
 *   Device preferences (cookie consent, dark mode) are kept.
 */

const USER_DATA_KEY_PREFIXES = [
  "layoff_intake_v1",
  "career-transition:",
  "resumes",
  "novapivots:calendar:",
  "novapivots:skills",
  "novapivots:skill-gaps",
  "novapivots:job-search-prefs",
  "novapivots:saved-searches",
  "novapivots:profile-prompt-dismissed",
];

export function userScopedKey(base: string, userId: string | null | undefined): string | null {
  if (!userId) return null;
  return `${base}:${userId}`;
}

export function clearUserLocalStorage(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && USER_DATA_KEY_PREFIXES.some((p) => key === p || key.startsWith(p))) {
        toRemove.push(key);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage unavailable */
  }
  try {
    sessionStorage.clear();
  } catch {
    /* storage unavailable */
  }
}
