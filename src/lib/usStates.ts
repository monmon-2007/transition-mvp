/**
 * US state lookup. Replaces the old `governingLaw.slice(0, 2)` guess, which turned
 * "New York" into "NE" (Nebraska) and "Texas" into "TE".
 */

export const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
  PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
  PR: "Puerto Rico",
};

// Longest names first so "West Virginia" matches before "Virginia", "Arkansas" before "Kansas".
const NAMES_LONGEST_FIRST = Object.entries(US_STATES).sort((a, b) => b[1].length - a[1].length);

/**
 * Finds a US state in free text such as "Austin, TX", "State of New York" or
 * "governed by the laws of California". Returns the two-letter code, or null.
 */
export function parseUsState(text: string | null | undefined): string | null {
  if (!text) return null;
  const lower = text.toLowerCase();

  for (const [code, name] of NAMES_LONGEST_FIRST) {
    const n = name.toLowerCase();
    let i = lower.indexOf(n);
    while (i !== -1) {
      const before = i === 0 ? " " : lower[i - 1];
      const after = lower[i + n.length] ?? " ";
      // Whole words only, and don't read "West Virginia" as "Virginia".
      const precededByWest = code === "VA" && lower.slice(Math.max(0, i - 5), i) === "west ";
      if (!/[a-z]/.test(before) && !/[a-z]/.test(after) && !precededByWest) return code;
      i = lower.indexOf(n, i + 1);
    }
  }

  // Standalone upper-case codes ("Austin, TX"). Upper case only, so words like "or", "in"
  // or "me" in ordinary text aren't mistaken for Oregon, Indiana or Maine.
  for (const match of text.matchAll(/\b([A-Z]{2})\b/g)) {
    if (US_STATES[match[1]]) return match[1];
  }
  return null;
}
