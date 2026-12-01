import type { Metadata } from "next";
import { FreePlanPage } from "@/components/distribution/freeplan/FreePlanPage";

export const metadata: Metadata = {
  title: "Free layoff deadline checklist (printable)",
  description:
    "A free, printable checklist of the first deadlines after a layoff: unemployment, COBRA, Marketplace enrollment, final pay, severance review and visa grace periods. Official sources only.",
  alternates: { canonical: "/free-plan" },
};

export default function FreePlanIndexPage() {
  return <FreePlanPage state={null} />;
}
