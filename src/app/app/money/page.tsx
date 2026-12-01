"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useDashboard } from "@/lib/dashboard/DashboardContext";
import FinancialRunwayCard from "@/components/dashboard/FinancialRunwayCard";
import RunwayProjectionChart from "@/components/dashboard/RunwayProjectionChart";
import CoverageComparison from "@/components/money/CoverageComparison";
import UnemploymentEstimator from "@/components/dashboard/UnemploymentEstimator";
import RunwayShareView from "@/components/dashboard/RunwayShareView";
import { MoneyCards } from "@/components/rules/RuleCards";
import { saveMonthlyExpenses } from "@/lib/api/layoffIntake";
import { parseDate } from "@/lib/deadlines/dates";
import { planInputsKey, usePlanInputs } from "@/lib/planInputs";
import { computeRunway, projectRunway } from "@/lib/runway";
import { Loader2, Share2 } from "lucide-react";
import { parseUsState } from "@/lib/usStates";

export default function RunwayPage() {
  const { intake, monthlyExpenses, setMonthlyExpenses } = useDashboard();
  const [showShare, setShowShare] = useState(false);
  const [uiBenefit, setUiBenefit] = useState<{ monthly: number; weeks: number } | null>(null);

  const { data: session } = useSession();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  // Money answers (severance, PTO, FSA, premiums) stay in this browser, scoped to the user.
  const { inputs: plan, update, loaded } = usePlanInputs(userId ? planInputsKey(userId) : null);

  // Start the state from the intake's location until the user picks one.
  useEffect(() => {
    if (!loaded || plan.workState || !intake) return;
    const state = parseUsState(intake.location) ?? parseUsState(intake.governingLaw);
    if (state) update({ workState: state });
  }, [loaded, plan.workState, intake, update]);

  async function handleSave(amount: number) {
    setMonthlyExpenses(amount);
    try {
      await saveMonthlyExpenses(amount);
    } catch (err) {
      console.error("Failed to save monthly expenses:", err);
    }
  }

  if (!intake) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
      </div>
    );
  }

  const runway = monthlyExpenses ? computeRunway(intake, monthlyExpenses) : null;
  const scenarios = runway
    ? projectRunway(runway, {
        cutExpensesPercent: 20,
        unemploymentWeekly: uiBenefit ? Math.round((uiBenefit.monthly * 12) / 52) : undefined,
        unemploymentWeeks: uiBenefit?.weeks,
      })
    : [];
  const separation = parseDate(intake.terminationDate) ?? parseDate(intake.lastWorkingDay) ?? parseDate(plan.terminationDate);

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Main runway card */}
      <div className="relative">
        <FinancialRunwayCard
          intake={intake}
          monthlyExpenses={monthlyExpenses}
          onSave={handleSave}
        />
        {runway && (
          <button
            onClick={() => setShowShare(true)}
            className="absolute top-6 right-6 flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>
        )}
      </div>

      {/* Projection chart */}
      {scenarios.length > 0 && (
        <RunwayProjectionChart scenarios={scenarios} />
      )}

      {/* Health coverage: the biggest monthly cost most people can change */}
      <CoverageComparison defaultZip={intake.location?.match(/\b\d{5}\b/)?.[0]} />

      {loaded && (
        <>
          <UnemploymentEstimator
            plan={plan}
            update={update}
            onAddToRunway={(monthly, weeks) => setUiBenefit({ monthly, weeks })}
          />
          <MoneyCards plan={plan} update={update} separation={separation} />
        </>
      )}

      {/* Share modal */}
      {showShare && runway && (
        <RunwayShareView
          runway={runway}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}
