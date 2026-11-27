"use client";

import { useState } from "react";
import { Calculator, MessageSquareText } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import OfferComparisonCalc from "@/components/dashboard/OfferComparisonCalc";
import OfferNegotiationGuide from "@/components/dashboard/OfferNegotiationGuide";
import UpgradePrompt from "@/components/UpgradePrompt";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function OfferPage() {
  const { isProPlus, loading } = useSubscription();
  const [open, setOpen] = useState<"compare" | "negotiate" | null>(null);

  return (
    <div>
      <PageHeader
        eyebrow="Offer"
        title="When an offer comes in"
        description="Compare offers on total value, not just salary, and plan how to ask for more."
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : !isProPlus ? (
        <UpgradePrompt feature="Offer comparison and negotiation help" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Calculator className="size-4 text-primary" aria-hidden /> Compare offers
              </CardTitle>
              <CardDescription>Base, bonus, equity and benefits side by side, as yearly totals.</CardDescription>
            </CardHeader>
            <CardContent className="flex-1" />
            <CardFooter>
              <Button onClick={() => setOpen("compare")}>Open the comparison</Button>
            </CardFooter>
          </Card>
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquareText className="size-4 text-primary" aria-hidden /> Negotiate
              </CardTitle>
              <CardDescription>Step-by-step guidance and timing for asking about salary, equity and start date.</CardDescription>
            </CardHeader>
            <CardContent className="flex-1" />
            <CardFooter>
              <Button onClick={() => setOpen("negotiate")}>Open the guide</Button>
            </CardFooter>
          </Card>
        </div>
      )}

      {open === "compare" && <OfferComparisonCalc onClose={() => setOpen(null)} />}
      {open === "negotiate" && <OfferNegotiationGuide onClose={() => setOpen(null)} />}
    </div>
  );
}
