/**
 * What the user adds to the lawyer-ready brief (chosen questions, their own questions, a
 * timeline of events, the documents checklist, optional cover details). Kept in this browser
 * only, like the plan's extended inputs: it can describe health or immigration events, and
 * it never needs to reach the server. localStorage is wrapped so blocked storage never breaks
 * the page.
 */

export type TimelineEvent = { id: string; date: string; text: string };

export type DocumentKey =
  | "offer_letter" | "handbook" | "equity_grants" | "pay_stubs" | "performance_reviews" | "termination_letter" | "benefits_summary";

export const DOCUMENTS: { key: DocumentKey; label: string }[] = [
  { key: "offer_letter", label: "Offer letter or employment contract" },
  { key: "handbook", label: "Employee handbook or severance policy" },
  { key: "equity_grants", label: "Equity grant documents" },
  { key: "pay_stubs", label: "Recent pay stubs" },
  { key: "performance_reviews", label: "Performance reviews" },
  { key: "termination_letter", label: "Termination or layoff letter" },
  { key: "benefits_summary", label: "Benefits summary or COBRA notice" },
];

export type BriefNotes = {
  chosenQuestions: string[];
  ownQuestions: string[];
  timeline: TimelineEvent[];
  documents: Partial<Record<DocumentKey, boolean>>;
  cover: { hireDate?: string; noticeDate?: string; role?: string; name?: string };
};

export const EMPTY_NOTES: BriefNotes = { chosenQuestions: [], ownQuestions: [], timeline: [], documents: {}, cover: {} };

export const notesKey = (userId: string, passId: string) => `novapivots:brief:v1:${userId}:${passId}`;

export function loadNotes(key: string): BriefNotes {
  try {
    const raw = typeof window === "undefined" ? null : window.localStorage.getItem(key);
    if (!raw) return { ...EMPTY_NOTES };
    const parsed = JSON.parse(raw) as Partial<BriefNotes>;
    return {
      chosenQuestions: Array.isArray(parsed.chosenQuestions) ? parsed.chosenQuestions.filter((q) => typeof q === "string") : [],
      ownQuestions: Array.isArray(parsed.ownQuestions) ? parsed.ownQuestions.filter((q) => typeof q === "string") : [],
      timeline: Array.isArray(parsed.timeline)
        ? parsed.timeline.filter((e): e is TimelineEvent => !!e && typeof e.text === "string" && typeof e.date === "string")
        : [],
      documents: parsed.documents && typeof parsed.documents === "object" ? parsed.documents : {},
      cover: parsed.cover && typeof parsed.cover === "object" ? parsed.cover : {},
    };
  } catch {
    return { ...EMPTY_NOTES };
  }
}

/** Returns false when storage is unavailable (private mode, blocked cookies). */
export function saveNotes(key: string, notes: BriefNotes): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}

/** Timeline events sorted by date (undated last). */
export function sortedTimeline(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
}
