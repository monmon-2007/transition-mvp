/** Shapes returned by the backend's preview, locator and brief endpoints (see the Java controllers). */

export type Consideration = { amount: string | null; currency: string | null; schedule: string | null };

export type AgreementDeadline = {
  label: string;
  dateOrRule: string;
  /** ISO date, only when the agreement states an exact calendar date. */
  date: string | null;
  sourcePage: number | null;
  sourceQuote: string | null;
  quoteVerified: boolean;
  confidence: "high" | "medium" | "low";
};

export type UnlockedClause = {
  id: string;
  clauseType: string;
  title: string;
  category: string;
  section: string | null;
  page: number | null;
  quote: string | null;
  quoteVerified: boolean;
  paraphrase: string | null;
  confidence: string;
  locked: false;
};

/** Locked clauses carry only title, category and page; their wording never reaches the browser. */
export type LockedClause = { id: string; title: string; category: string; page: number | null; locked: true };

export type ClauseView = UnlockedClause | LockedClause;

export type PreviewView = {
  id: string;
  status: "uploading" | "assembling" | "processing" | "ready" | "rejected" | "failed" | "deleted";
  access: "none" | "free" | "full";
  fileName: string | null;
  pageCount: number | null;
  createdAt: string;
  rawDeleteAfter: string | null;
  extractionDeleteAfter: string | null;
  fileDeleted: boolean;
  scannedPages: number[];
  pageNumbersReliable: boolean;
  header: { documentType: string; employer: string | null; governingLaw: string | null; consideration: Consideration | null } | null;
  deadlines: AgreementDeadline[];
  clauses: ClauseView[];
  counts: { dates: number; clauses: number; unlocked: number };
  failureCode: string | null;
  failureMessage: string | null;
};

export type PreviewSummary = {
  id: string;
  status: PreviewView["status"];
  fileName: string | null;
  pageCount: number | null;
  free: boolean;
  createdAt: string;
  rawDeleteAfter: string | null;
  extractionDeleteAfter: string | null;
  fileDeleted: boolean;
  extractionDeleted: boolean;
  failureCode: string | null;
  failureMessage: string | null;
};

export type PreviewConfig = {
  enabled: boolean;
  disabledReason: string | null;
  model: string;
  modelIsCovered: boolean;
  maxBytes: number;
  maxPages: number;
  chunkBytes: number;
  unpaidRawDays: number;
  unpaidExtractionDays: number;
  paidDaysAfterPass: number;
  spendPaused: boolean;
  /** Added by the Next route. */
  turnstileSiteKey: string | null;
};

export type Eligibility = { canCreate: boolean; reason: string | null; existingPreviewId: string | null; free: boolean };

export type LocatorMatch = { section: string | null; page: number | null; quote: string | null; verified: boolean };

export type LocatorResponse = {
  kind: "results" | "no_match" | "deflection" | "negotiation";
  topicKey: string | null;
  topicLabel: string;
  query: string | null;
  matches: LocatorMatch[];
  clauseTypes: string[];
  scannedPages: number[];
  aiAssisted: boolean;
};

export type BriefData = {
  passId: string;
  passEndsAt: string | null;
  preparedOn: string;
  cover: {
    name: string | null;
    employer: string | null;
    role: string | null;
    location: string | null;
    lastWorkingDay: string | null;
    terminationDate: string | null;
  };
  intake: Record<string, string | null>;
  agreements: PreviewView[];
};

export function isUnlocked(c: ClauseView): c is UnlockedClause {
  return !c.locked;
}

/** Human labels for the backend's document_type values. */
export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  severance_agreement: "Severance agreement",
  separation_agreement: "Separation agreement",
  release_agreement: "Release agreement",
  termination_letter: "Termination letter",
  employment_agreement: "Employment agreement",
  offer_letter: "Offer letter",
  equity_plan_or_grant: "Equity plan or grant",
  benefits_notice: "Benefits notice",
  other_employment_document: "Employment document",
};
