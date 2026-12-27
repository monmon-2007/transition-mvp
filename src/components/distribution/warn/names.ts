/**
 * Company names people know, for employers that file with the state under a legal name
 * that doesn't contain it. Checked by hand; the notice facts still show the name as filed.
 */
const KNOWN_AS: { filed: RegExp; brand: string }[] = [{ filed: /^federal express\b/i, brand: "FedEx" }];

/** "Federal Express (FedEx)"; other names are returned as they are. */
export function displayName(name: string): string {
  const known = KNOWN_AS.find((k) => k.filed.test(name));
  return known && !name.toLowerCase().includes(known.brand.toLowerCase()) ? `${name} (${known.brand})` : name;
}
