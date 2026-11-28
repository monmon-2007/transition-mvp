"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import posthog from "posthog-js";
import { Check, Loader2 } from "lucide-react";
import { PLANS, type Plan } from "@/lib/pricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

/** Free and Transition Pass cards, shared by the landing page and /pricing. */
export default function PricingPlans({ source }: { source: "landing" | "pricing" }) {
  const { status } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function buyPass() {
    if (status !== "authenticated") {
      window.location.href = `/login?mode=register&next=${encodeURIComponent("/pricing")}`;
      return;
    }
    setLoading(true);
    setError(null);
    posthog.capture("checkout_started", { plan: "pass", source });
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pass" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error || "Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive" className="mx-auto max-w-3xl">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="mx-auto grid max-w-3xl items-stretch gap-5 md:grid-cols-2">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            loading={loading}
            authenticated={status === "authenticated"}
            onBuy={buyPass}
          />
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        One-time payment, never a subscription. Full refund within 14 days.{" "}
        <Link href="/refunds" className="underline hover:text-foreground">Refund policy</Link>
      </p>
    </div>
  );
}

function PlanCard({
  plan,
  loading,
  authenticated,
  onBuy,
}: {
  plan: Plan;
  loading: boolean;
  authenticated: boolean;
  onBuy: () => void;
}) {
  return (
    <Card className={cn("relative flex flex-col", plan.highlighted && "border-primary shadow-md")}>
      {plan.highlighted && (
        <Badge variant="solid" className="absolute -top-2.5 left-6">No subscription</Badge>
      )}
      <CardHeader>
        <CardTitle className="text-lg">{plan.name}</CardTitle>
        <CardDescription>{plan.description}</CardDescription>
        <p className="col-span-2 pt-2">
          <span className="text-4xl font-semibold tracking-tight text-foreground">{plan.price}</span>
          <span className="ml-2 text-sm text-muted-foreground">{plan.cadence}</span>
        </p>
      </CardHeader>
      <CardContent className="flex-1">
        <ul className="space-y-2.5 text-sm">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5">
              <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              <span className="text-foreground">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        {plan.id === "free" ? (
          <Button asChild variant="outline" className="w-full">
            <Link href={authenticated ? "/app" : "/login?mode=register"}>
              {authenticated ? "Go to my plan" : plan.cta}
            </Link>
          </Button>
        ) : (
          <Button className="w-full" onClick={onBuy} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="animate-spin" aria-hidden /> Opening checkout…
              </>
            ) : (
              plan.cta
            )}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
