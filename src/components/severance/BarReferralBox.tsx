"use client";

import { useState } from "react";
import { Scale } from "lucide-react";
import { ALL_BAR_REFERRALS, BAR_FALLBACK, barReferralFor, findingALawyerParts } from "@/lib/severance/barReferral";

/** The bar's link for the chosen state, or the general directory when we haven't verified one. */
export function BarLink({ state }: { state: string | null }) {
  const row = barReferralFor(state);
  if (row?.url) {
    return (
      <a href={row.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">
        {row.name}
      </a>
    );
  }
  return (
    <a href={BAR_FALLBACK.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">
      {BAR_FALLBACK.name}
    </a>
  );
}

/**
 * The "Finding a lawyer" box (report edge 11), in the approved words. Fee notes are shown only
 * for services whose own page we read; no referral fees of any kind.
 */
export default function BarReferralBox({ initialState, className }: { initialState: string | null; className?: string }) {
  const [state, setState] = useState<string | null>(initialState);
  const row = barReferralFor(state);
  const { before, after } = findingALawyerParts();
  return (
    <aside className={className ?? "rounded-xl border border-border bg-card p-5"} aria-labelledby="finding-a-lawyer">
      <h2 id="finding-a-lawyer" className="flex items-center gap-2 text-base font-semibold text-foreground">
        <Scale className="size-4 text-primary" aria-hidden /> Finding a lawyer
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-foreground">
        {before}
        <BarLink state={state} />
        {after}
      </p>
      {row?.fee_note && (
        <p className="mt-2 text-xs text-muted-foreground">
          {row.name}
          {row.scope ? ` (${row.scope})` : ""}: {row.fee_note} Checked on the bar&apos;s page on {row.last_verified}.
        </p>
      )}
      <label className="mt-3 flex items-center gap-2 text-xs text-muted-foreground print:hidden">
        State
        <select
          value={state ?? ""}
          onChange={(e) => setState(e.target.value || null)}
          className="rounded-md border border-input bg-card px-2 py-1 text-xs text-foreground"
        >
          <option value="">Choose…</option>
          {ALL_BAR_REFERRALS.map((r) => (
            <option key={r.state} value={r.state}>{r.stateName}</option>
          ))}
        </select>
      </label>
    </aside>
  );
}
