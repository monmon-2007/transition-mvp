/**
 * Render-time indexing gates (report edge 19). The pipeline's `indexable` covers state,
 * size or closure, notice age, effective date, listing status, overrides and the ~500-URL
 * budget. A page is indexed only if, on top of that:
 *   - the data is real (fixture data is never indexed),
 *   - the state's deadline block renders (final-pay and unemployment rules exist for it),
 *   - the state is open (OPEN_WARN_STATES).
 */

import { computeFinalPay } from "@/lib/rules/finalPay";
import { uiRow } from "@/lib/rules/unemployment";
import { isWarnState, type WarnStateCode } from "../states";
import type { WarnMeta, WarnNotice } from "./types";

export type GateContext = {
  fixture: boolean;
  /** Whether any state is open, for /layoffs itself. */
  anyOpen: boolean;
  /** Whether the state's rule block (final pay + unemployment) renders and the state is open. */
  stateReady: (code: WarnStateCode) => boolean;
};

/** True when W1's tables have both a final-pay rule and an unemployment row for the state. */
export function stateBlockReady(code: WarnStateCode): boolean {
  const probe = new Date(Date.UTC(2027, 0, 15));
  return computeFinalPay(code, { lastDay: probe }) !== null && uiRow(code) !== null;
}

export function gateContext(meta: Pick<WarnMeta, "fixture">, openStates: readonly WarnStateCode[]): GateContext {
  return {
    fixture: !!meta.fixture,
    anyOpen: openStates.length > 0,
    stateReady: (code) => openStates.includes(code) && stateBlockReady(code),
  };
}

export function noticeIndexable(n: WarnNotice, ctx: GateContext): boolean {
  return (
    !ctx.fixture &&
    ctx.anyOpen &&
    n.indexable &&
    n.status !== "no-longer-listed" &&
    isWarnState(n.state) &&
    ctx.stateReady(n.state)
  );
}

/** Report edge 19: a company page is indexed only with at least one indexed notice. */
export function companyIndexable(notices: WarnNotice[], ctx: GateContext): boolean {
  return notices.some((n) => noticeIndexable(n, ctx));
}

export function hubIndexable(code: WarnStateCode, ctx: GateContext): boolean {
  return !ctx.fixture && ctx.anyOpen && ctx.stateReady(code);
}

/** /layoffs itself: indexed when real data is showing and no filter is applied. */
export function indexPageIndexable(filtered: boolean, ctx: GateContext): boolean {
  return !filtered && !ctx.fixture && ctx.anyOpen;
}

export function robots(index: boolean): { index: boolean; follow: boolean } {
  return { index, follow: true };
}
