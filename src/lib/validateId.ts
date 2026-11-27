/**
 * Validate a route/query id before interpolating it into a backend path.
 * Only plain positive integers are accepted, so values like
 * "..%2Fusers%2F1%2Fsubscription" can never reach other backend endpoints.
 */
export function parsePositiveIntId(raw: string | null | undefined): string | null {
  if (typeof raw !== "string" || !/^[1-9][0-9]{0,18}$/.test(raw)) return null;
  return raw;
}

/**
 * Validate a backend user id (a UUID string) before putting it in a path.
 * Returns the id unchanged when it's a well-formed UUID, otherwise null.
 */
export function parseUserId(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(raw) ? raw : null;
}
