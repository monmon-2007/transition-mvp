"use client";

import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { useDashboard } from "@/lib/dashboard/DashboardContext";
import { computeDeadlines, type DeadlineItem } from "@/lib/deadlines";
import { deadlineInputFromIntake } from "@/lib/deadlines/fromIntake";
import { deadlineInputFromPlan, planInputsKey, usePlanInputs } from "@/lib/planInputs";
import { parseUsState } from "@/lib/usStates";

/**
 * The same deadlines the Deadlines page shows: the saved intake plus the extra answers kept
 * in this browser (plan inputs). Computed here, in the browser; only rule ids, generic
 * titles and dates are ever posted for reminders.
 */
export function useLocalDeadlines(): { items: DeadlineItem[]; healthConsent: boolean; ready: boolean; hasIntake: boolean } {
  const { intake } = useDashboard();
  const { data: session } = useSession();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const { inputs: plan, loaded } = usePlanInputs(userId ? planInputsKey(userId) : null);

  const baseInput = useMemo(() => {
    const base = deadlineInputFromIntake(intake);
    return { ...base, workState: parseUsState(intake?.location) ?? parseUsState(intake?.governingLaw) ?? null };
  }, [intake]);
  const items = useMemo(() => computeDeadlines(deadlineInputFromPlan(plan, baseInput)), [plan, baseInput]);

  return { items, healthConsent: intake?.healthDataConsent === "yes", ready: loaded, hasIntake: intake != null };
}
