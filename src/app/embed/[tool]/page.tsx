import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CobraCalculator } from "@/components/distribution/calculators/CobraCalculator";
import { CoverageCostCalculator } from "@/components/distribution/calculators/CoverageCostCalculator";
import { GracePeriodCalculator } from "@/components/distribution/calculators/GracePeriodCalculator";
import { SavingsRunwayCalculator } from "@/components/distribution/calculators/SavingsRunwayCalculator";
import { SeveranceReviewCalculator } from "@/components/distribution/calculators/SeveranceReviewCalculator";
import { isToolSlug, TOOL_LIST, TOOLS, toolPath, type ToolSlug } from "@/components/distribution/calculators/registry";
import { CALCULATOR_PRIVACY_LINE, EMBED_CREDIT } from "@/components/distribution/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOL_LIST.map((t) => ({ tool: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }): Promise<Metadata> {
  const { tool } = await params;
  if (!isToolSlug(tool)) return {};
  return { title: TOOLS[tool].h1, alternates: { canonical: toolPath(tool) } };
}

const CALCULATORS: Record<ToolSlug, React.ReactNode> = {
  "cobra-deadline-calculator": <CobraCalculator embed />,
  "severance-review-period-calculator": <SeveranceReviewCalculator embed />,
  "h1b-grace-period-calculator": <GracePeriodCalculator embed />,
  "savings-runway-calculator": <SavingsRunwayCalculator />,
  "cobra-vs-marketplace": <CoverageCostCalculator />,
};

export default async function EmbedPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  if (!isToolSlug(tool)) notFound();
  return (
    <main className="mx-auto max-w-3xl space-y-3">
      <h1 className="sr-only">{TOOLS[tool].h1}</h1>
      {CALCULATORS[tool]}
      <p className="text-xs text-muted-foreground">{CALCULATOR_PRIVACY_LINE}</p>
      {/* Report edge 18: a visible plain-text credit, never a keyword anchor. */}
      <p className="text-xs text-muted-foreground">{EMBED_CREDIT}</p>
    </main>
  );
}
