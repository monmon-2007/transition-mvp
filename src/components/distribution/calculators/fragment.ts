/**
 * Shareable calculator links carry dates only, and only in the URL fragment
 * (#d=2027-01-15), which browsers never send to the server (report edge 18).
 */

function validIso(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** Reads the allowed keys from "#d=2027-01-15&n=2027-01-20"; anything that isn't a real date is ignored. */
export function readDateFragment(hash: string, keys: readonly string[]): Record<string, string> {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const out: Record<string, string> = {};
  for (const key of keys) {
    const value = params.get(key);
    if (value && validIso(value)) out[key] = value;
  }
  return out;
}

/** "d=2027-01-15&n=2027-01-20" for the given dates, skipping empty or invalid ones. */
export function buildDateFragment(values: Record<string, string | null | undefined>, keys: readonly string[]): string {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = values[key];
    if (value && validIso(value)) params.set(key, value);
  }
  return params.toString();
}

/** A full link to `path` with the dates in the fragment, never in the query string. */
export function shareableLink(origin: string, path: string, values: Record<string, string | null | undefined>, keys: readonly string[]): string {
  const fragment = buildDateFragment(values, keys);
  return `${origin}${path}${fragment ? `#${fragment}` : ""}`;
}
