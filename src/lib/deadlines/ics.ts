import type { DeadlineItem } from "./index";

/**
 * Builds an iCalendar (.ics) file with one all-day event per dated deadline, each with
 * a reminder 3 days before. Works with Google Calendar, Apple Calendar and Outlook.
 */

/** Escape text per RFC 5545 §3.3.11. */
function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold lines longer than 75 octets (RFC 5545 §3.1). */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  for (const ch of line) {
    const next = current + ch;
    if (new TextEncoder().encode(next).length > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const compact = (iso: string) => iso.replace(/-/g, "");

function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function stamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function buildDeadlinesIcs(items: DeadlineItem[], now: Date = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NovaPivots//Deadlines//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:NovaPivots deadlines",
  ];

  for (const item of items) {
    if (!item.dueDate) continue;
    const description = [
      item.whatToDo,
      item.notice ? `Note: ${item.notice}` : "",
      `How this date was worked out: ${item.howCalculated}`,
      `Check: ${item.confirm}`,
      item.source.citation ? `Rule: ${item.source.citation}` : "",
      item.source.url ? `Source: ${item.source.url}` : "",
      "General information, not legal advice. If your documents give a different date, go by your documents.",
    ]
      .filter(Boolean)
      .join("\n\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${item.id}-${compact(item.dueDate)}@novapivots.com`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${compact(item.dueDate)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(item.dueDate))}`,
      `SUMMARY:${escapeText(item.basis === "estimated" ? `${item.title} (estimated)` : item.title)}`,
      `DESCRIPTION:${escapeText(description)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(`In 3 days: ${item.title}`)}`,
      "TRIGGER:-P3D",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
