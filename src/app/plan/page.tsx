import type { Metadata } from "next";
import { FreePlan } from "./FreePlan";

const BASE_METADATA: Metadata = {
  title: "Free layoff deadline plan",
  description:
    "Your severance, COBRA, Marketplace, unemployment, final-paycheck, 401(k) loan and stock option dates in order, each with its source. Calculated in your browser; no account needed.",
  alternates: { canonical: "/plan" },
};

/** Prefilled links from WARN notice pages (?state=&date=&company=) stay out of search results. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const params = await searchParams;
  const prefilled = ["state", "date", "company"].some((k) => params[k] !== undefined);
  return prefilled ? { ...BASE_METADATA, robots: { index: false, follow: true } } : BASE_METADATA;
}

export default function PlanPage() {
  return <FreePlan />;
}
