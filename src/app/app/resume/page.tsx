"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useDashboard } from "@/lib/dashboard/DashboardContext";
import type { IntakeContext } from "@/app/onboarding/resume/page";

const ResumeBuilder = dynamic(() => import("@/app/onboarding/resume/page"), {
  ssr: false,
}) as React.ComponentType<{ intakeContext?: IntakeContext }>;

export default function ResumesPage() {
  const { intake, runway } = useDashboard();

  return (
    <ResumeBuilder
      intakeContext={{
        role: intake?.jobTitle ?? null,
        company: intake?.employer ?? null,
        runwayRiskLevel: runway?.riskLevel ?? null,
      }}
    />
  );
}
