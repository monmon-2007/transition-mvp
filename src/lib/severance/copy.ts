/**
 * Approved copy from the verified-edges report (edges 7, 11, 14, 15, 16, 26), used verbatim;
 * only the braces are filled. Strings marked "factual, not from the report" restate a
 * product fact (a retention period, a consent) where the report gives no wording.
 */
import { PASS_DAYS, PASS_PRICE_USD, REFUND_WINDOW_DAYS } from "@/lib/pricing";

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => (k in values ? String(values[k]) : `{${k}}`));

/** [P1, under the free deadline list] */
export const P1_DEADLINE_CARD =
  "{deadline_label} is {date} ({days_left} days from today). Understand every clause in your agreement before then.";

/** [P2, under the preview] */
export const P2_PREVIEW_CARD =
  `Free preview: {n_dates} dates found and 2 of {n_clauses} clauses explained. Unlock all {n_clauses} explanations, questions to ask a lawyer and your lawyer-ready brief. $${PASS_PRICE_USD} one-time · ${PASS_DAYS} days · no subscription · ${REFUND_WINDOW_DAYS}-day full refund.`;

/** [P3] A small link on each locked item. */
export const P3_LOCKED_LINK = "Unlock with the pass";

/** [Upload transparency box]. The middle sentence is shown only when the model isn't a Covered Model. */
export const TRANSPARENCY_SEND = "To explain your agreement, we send it to Anthropic's Claude API. Anthropic doesn't train on it.";
export const TRANSPARENCY_NOT_COVERED =
  "On the model we use, Anthropic doesn't keep it by default, though content flagged by its safety systems may be kept for up to 2 years.";
export const TRANSPARENCY_DELETE = "We delete the file {n} days after your pass ends, or immediately when you click Delete.";
/** Factual, not from the report: retention without a pass (report edge 7, Retention row). */
export const TRANSPARENCY_UNPAID =
  "Without a pass, we delete the file {raw_days} days after you upload it and what we pulled from it after {extraction_days} days.";

/** The consent checkbox (factual, not from the report): names health and immigration data and the retention periods. */
export const UPLOAD_CONSENT_VERSION = "2026-12-01";
export const UPLOAD_CONSENT =
  "I agree that NovaPivots may process this agreement, including any health-coverage or immigration information in it, to show me its dates and clauses. Without a pass, the file is deleted {raw_days} days after upload and what's pulled from it after {extraction_days} days; with a pass, both are deleted {paid_days} days after the pass ends. I can delete them sooner at any time.";

/** Texas-style notice, shown at upload, on every result page and in the terms. */
export const NOT_A_SUBSTITUTE = "NovaPivots is not a substitute for the advice of an attorney.";

/**
 * Factual, not from the report: the banner at the top of every agreement result, so the AI
 * disclosure and the attorney notice are conspicuous rather than only in a footnote.
 */
export const AI_RESULT_BANNER =
  "Written by AI from your agreement. It explains what the text says; it isn't legal advice and creates no attorney-client relationship. " +
  NOT_A_SUBSTITUTE;

/** Factual, not from the report: under the brief's title, so it prints on the first page. */
export const BRIEF_NOTICE =
  "Prepared with AI-assisted software. Not legal advice, not privileged, and no attorney-client relationship with NovaPivots. " + NOT_A_SUBSTITUTE;

/** [Banner] for Find in my agreement, in large type. */
export const LOCATOR_BANNER =
  "You're using an AI tool. It finds and quotes text from your own document. It is not a lawyer and does not give legal advice. NovaPivots is not a substitute for the advice of an attorney.";

export const LOCATOR_RESULTS_HEADING = "Your agreement mentions \"{topic}\" in {n} places";
export const LOCATOR_RESULT_LINE = "Section {x}, page {p}: \"{quote}\"";
export const LOCATOR_EXPLAINER_HEADING = "What this kind of clause generally covers (general information)";
export const LOCATOR_EXPLAINER_REVIEWED = "reviewed by a licensed attorney on {date}";
export const LOCATOR_QUESTIONS_HEADING = "Questions you may want to ask a lawyer:";
export const LOCATOR_NO_MATCH =
  "We didn't find \"{topic}\" in the text we could read. That doesn't mean your agreement doesn't address it. Scanned pages, attachments or other documents (like your offer letter, equity plan or arbitration agreement) may cover it.";
export const LOCATOR_DEFLECTION =
  "That question asks how the law applies to your situation, which NovaPivots can't answer. Here's where your agreement talks about it: {citations}. An employment lawyer can answer it. You can find one through your state bar's lawyer referral service: {link}.";
export const SCANNED_PAGES_NOTE = "We couldn't check the exact words on scanned pages";

/** [Footer on every page] of the brief. */
export const BRIEF_FOOTER =
  "Prepared by you using NovaPivots software. NovaPivots is not a law firm and this is not legal advice. Explanations are general and may contain errors; give your lawyer the original agreement.";

/** [Finding a lawyer] */
export const FINDING_A_LAWYER =
  "Many bar referral services charge $25–$50 for a first 30-minute consult (verified {month_year}). Your state bar's service: {link}. We aren't paid for this link.";

/** Deletion confirmation (report edge 14). */
export const DELETION_CONFIRMATION =
  "We've deleted your NovaPivots account, uploaded documents, extracted terms, deadlines and reminders. A few records remain for legal reasons: Stripe keeps payment records it is required to retain, we keep tax and accounting records of your purchase, and Anthropic, which processed your agreement, may keep it for a limited time under its own retention rules. Encrypted backups that contain your data expire within 35 days.";

/** Hardship (report edge 15). */
export const HARDSHIP_AUTO_REPLY = "Thanks. We review requests within 2 business days.";

/** Testimonials (report edge 16). */
export const TESTIMONIAL_EMAIL_SUBJECT = "How has NovaPivots helped, or not?";
export const TESTIMONIAL_BETA_DISCLOSURE = "Beta tester · received a free pass";
/** Factual, not from the report: the consent-to-publish checkbox, versioned. */
export const TESTIMONIAL_CONSENT_VERSION = "2026-12-01";
export const TESTIMONIAL_CONSENT =
  "You may publish what I wrote on the NovaPivots website with the name above (or \"NovaPivots user\" if I left it blank). If you shorten it or fix typos, you'll ask me to approve the new version first, and I can withdraw this at any time.";

/** Phrases no W2 surface may show as a product claim (report "never say" lists). */
export const NEVER_SAY = [
  /\brisk score\b/i,
  /\bred flags?\b/i,
  /\blawyer-grade\b/i,
  /\brisky clauses?\b/i,
  /\bAI lawyer\b/i,
  /\bAI severance review\b/i,
  /\bcatches every problem\b/i,
  /\bknow if you should sign\b/i,
  /\bsaves you money\b/i,
  /\bcuts consult time\b/i,
  /\byou should\b/i,
  /\byou are owed\b/i,
  /\bcompare at\b/i,
  /\bonly \d+ left\b/i,
];
