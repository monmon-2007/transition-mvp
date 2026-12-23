/**
 * The extended plan inputs (401(k) loan, spouse plan, option grants, RSU vests, PTO,
 * WARN notice, withholding and FSA figures, ...) live only in this browser, never on the
 * server. That keeps "your free plan is calculated in your browser" true and keeps
 * health-related answers off the server. Signed-in users get a key scoped to their user
 * id (cleared on sign-out, like other user drafts); the no-account plan uses its own key.
 * Reminders, when a user asks for them, post only { rule_id, title, due_date }.
 */

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { DeadlineInput } from "@/lib/deadlines";
import type { OptionGrant } from "@/lib/rules/options";
import type { Vest } from "@/lib/rules/rsu";
import { userScopedKey } from "@/lib/userStorage";

export type PlanInputs = {
  // Core dates: the free plan asks for these; signed-in users also have them in their intake.
  terminationDate?: string | null;
  severanceReceivedDate?: string | null;
  severanceSignDeadline?: string | null;
  releaseRequired?: boolean | null;
  healthCoverageEnds?: string | null;
  hasFsa?: boolean | null;
  equityType?: string | null;
  exerciseDeadline?: string | null;
  visaType?: string | null;
  returnEquipmentDeadline?: string | null;
  workState?: string | null;

  // Situation
  age40Plus?: boolean | null;
  groupLayoff?: boolean | null;

  // Final pay
  nextPayday?: string | null;
  payPeriodEnd?: string | null;
  wageDemandDate?: string | null;

  // 401(k)/403(b) loan
  has401kLoan?: boolean | null;
  loanBalance?: number | null;
  loanOffsetDate?: string | null;
  loanOffsetReason?: "separation" | "other" | null;
  loanCurePeriodDays?: number | null;
  loanCashReceivedDate?: string | null;

  // Spouse's plan
  spouseHasPlan?: "yes" | "no" | "unsure" | null;
  losingMedicaidChip?: boolean | null;

  // Equity
  optionGrants?: OptionGrant[];
  rsuVests?: Vest[];
  rsuPrice?: number | null;
  separationSource?: string | null;

  // Visa
  authorizedStayEnd?: string | null;

  // Money
  annualSalary?: number | null;
  ptoHours?: number | null;
  ptoPaidOutPerPolicy?: boolean | null;
  severanceGross?: number | null;
  severanceForm?: "lump" | "installments" | "continuation" | null;
  severanceFirstPaymentDate?: string | null;
  bonus?: number | null;
  ytdWages?: number | null;
  ytdSupplemental?: number | null;
  noticePay?: boolean | null;

  // WARN screener
  warnNoticeDate?: string | null;
  employerHeadcount?: "under50" | "50to99" | "100plus" | "unsure" | null;
  siteLayoff?: "yes" | "no" | "unsure" | null;
  paidThroughNotice?: boolean | null;
  njFullYears?: number | null;
  njWeeklyFinal?: number | null;
  njWeeklyAverage?: number | null;

  // Health money
  deductiblePaid?: number | null;
  hasHsa?: boolean | null;
  plannedMetal?: string | null;
  fsaType?: "health" | "limited" | "dependent" | null;
  fsaElection?: number | null;
  fsaReimbursed?: number | null;
  fsaContributed?: number | null;
  fsaCoverageEnd?: string | null;
  fsaRunOutDays?: number | null;
  cobraMonthly?: number | null;
  marketplaceMonthly?: number | null;
  /** Months the user expects to need coverage, for the ledger's COBRA-vs-Marketplace line. */
  coverageMonths?: number | null;

  /** Set when the plan was prefilled from a public WARN notice link (/plan?state=&date=&company=). */
  prefilledFrom?: { company: string | null; date: string } | null;

  // Pre-layoff checklist progress (ids of checked items)
  getReadyDone?: string[];
};

/** The no-account plan's key. Not user data in the sign-out sense: it was never tied to an account. */
export const ANON_PLAN_KEY = "novapivots:free-plan:v1";
const USER_PLAN_BASE = "career-transition:plan-inputs";

export function planInputsKey(userId: string | null | undefined): string {
  return userScopedKey(USER_PLAN_BASE, userId) ?? ANON_PLAN_KEY;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A tiny store over localStorage. Writes also go to memory, so the plan keeps working for
// this visit when the browser refuses storage (private mode, blocked cookies).
const memory = new Map<string, string | null>();
const failedWrites = new Set<string>();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && !e.key.startsWith(USER_PLAN_BASE) && e.key !== ANON_PLAN_KEY) return;
    // Another tab changed the plan: drop this tab's cached copy so the new value is read.
    if (e.key === null) memory.clear();
    else memory.delete(e.key);
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readRaw(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseInputs(raw: string | null): PlanInputs {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPlainObject(parsed) ? (parsed as PlanInputs) : {};
  } catch {
    return {};
  }
}

export function loadPlanInputs(key: string): PlanInputs {
  return parseInputs(readRaw(key));
}

/** Returns false when the browser blocks storage; the plan still works for this visit. */
export function savePlanInputs(key: string, inputs: PlanInputs): boolean {
  const raw = JSON.stringify(inputs);
  memory.set(key, raw);
  let ok = true;
  try {
    localStorage.setItem(key, raw);
    failedWrites.delete(key);
  } catch {
    failedWrites.add(key);
    ok = false;
  }
  notify();
  return ok;
}

export function clearPlanInputs(key: string): void {
  memory.set(key, null);
  try {
    localStorage.removeItem(key);
  } catch {
    /* storage unavailable */
  }
  notify();
}

const noSubscribe = () => () => {};

/**
 * Plan inputs for a storage key, saved on every change. Reads go through
 * useSyncExternalStore, so server rendering and hydration see an empty plan and the
 * stored one appears right after; `loaded` turns true at that point. `persisted` turns
 * false when the browser refuses storage, so the page can say so.
 */
export function usePlanInputs(key: string | null) {
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  const raw = useSyncExternalStore(
    subscribe,
    () => (key ? readRaw(key) : null),
    () => null,
  );
  const persisted = useSyncExternalStore(
    subscribe,
    () => (key ? !failedWrites.has(key) : true),
    () => true,
  );
  const inputs = useMemo(() => parseInputs(raw), [raw]);

  const update = useCallback(
    (patch: Partial<PlanInputs>) => {
      if (!key) return;
      // Merge into what's stored now, so quick successive updates never lose each other.
      savePlanInputs(key, { ...loadPlanInputs(key), ...patch });
    },
    [key],
  );

  const clear = useCallback(() => {
    if (key) clearPlanInputs(key);
  }, [key]);

  return { inputs, update, clear, loaded: isClient && key !== null, persisted };
}

/** True until the user has answered something. A date or state filled in from a WARN notice link doesn't count. */
export function isUntouchedPlan(plan: PlanInputs): boolean {
  const prefilled = plan.prefilledFrom ? new Set(["terminationDate", "workState", "prefilledFrom"]) : new Set<string>();
  return Object.entries(plan).every(
    ([key, value]) => prefilled.has(key) || value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0),
  );
}

function filled<T>(value: T | null | undefined): value is T {
  return value !== undefined && value !== null && value !== "";
}

/**
 * Merges plan inputs into the engine's input. Values from the server intake (`base`)
 * win for the core dates; the browser-only answers fill everything else.
 */
export function deadlineInputFromPlan(plan: PlanInputs, base: DeadlineInput = {}): DeadlineInput {
  const prefer = <T,>(a: T | null | undefined, b: T | null | undefined): T | null => (filled(a) ? a : filled(b) ? b : null);
  return {
    ...base,
    terminationDate: prefer(base.terminationDate ?? base.lastWorkingDay, plan.terminationDate),
    severanceSignDeadline: prefer(base.severanceSignDeadline, plan.severanceSignDeadline),
    severanceReceivedDate: prefer(base.severanceReceivedDate, plan.severanceReceivedDate),
    releaseRequired: prefer(base.releaseRequired, plan.releaseRequired),
    healthCoverageEnds: prefer(base.healthCoverageEnds, plan.healthCoverageEnds),
    hasFsa: prefer(base.hasFsa, plan.hasFsa),
    equityType: prefer(base.equityType, plan.equityType),
    exerciseDeadline: prefer(base.exerciseDeadline, plan.exerciseDeadline),
    visaType: prefer(base.visaType, plan.visaType),
    returnEquipmentDeadline: prefer(base.returnEquipmentDeadline, plan.returnEquipmentDeadline),
    // Answers the user gives on the plan itself win over older intake guesses.
    age40Plus: prefer(plan.age40Plus, base.age40Plus),
    groupLayoff: prefer(plan.groupLayoff, base.groupLayoff),
    workState: prefer(plan.workState, base.workState),
    nextPayday: plan.nextPayday ?? null,
    payPeriodEnd: plan.payPeriodEnd ?? null,
    wageDemandDate: plan.wageDemandDate ?? null,
    has401kLoan: plan.has401kLoan ?? null,
    loanBalance: plan.loanBalance ?? null,
    loanOffsetDate: plan.loanOffsetDate ?? null,
    loanOffsetReason: plan.loanOffsetReason ?? null,
    loanCurePeriodDays: plan.loanCurePeriodDays ?? null,
    loanCashReceivedDate: plan.loanCashReceivedDate ?? null,
    spouseHasPlan: plan.spouseHasPlan ?? null,
    losingMedicaidChip: plan.losingMedicaidChip ?? null,
    optionGrants: plan.optionGrants ?? null,
    authorizedStayEnd: plan.authorizedStayEnd ?? null,
    fsaCoverageEnd: plan.fsaCoverageEnd ?? null,
    fsaRunOutDays: plan.fsaRunOutDays ?? null,
  };
}
