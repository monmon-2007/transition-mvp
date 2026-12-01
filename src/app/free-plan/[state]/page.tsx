import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FreePlanPage } from "@/components/distribution/freeplan/FreePlanPage";
import { stateBySlug, WARN_STATES } from "@/components/distribution/states";

type Params = { params: Promise<{ state: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(WARN_STATES).map((s) => ({ state: s.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const st = stateBySlug((await params).state);
  if (!st) return {};
  return {
    title: `Layoff deadline checklist for ${st.name} (printable)`,
    description: `Free, printable: unemployment, COBRA, Marketplace and final-pay deadlines in ${st.name}, with official links only.`,
    alternates: { canonical: `/free-plan/${st.slug}` },
    // Print handouts for partners; the state hubs are the indexed state pages.
    robots: { index: false, follow: true },
  };
}

export default async function FreePlanStatePage({ params }: Params) {
  const st = stateBySlug((await params).state);
  if (!st) notFound();
  return <FreePlanPage state={st.code} />;
}
