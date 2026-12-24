"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { Check } from "lucide-react";
import { HARDSHIP_LINK_COPY, PLANS, PRICE_STRING, type Plan } from "@/lib/pricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { EXAMPLE_PATH } from "@/lib/severance/startLink";
import { cn } from "@/lib/utils";
import BuyPassButton from "./BuyPassButton";

/** Free and Severance Pass cards, shared by the landing page and /pricing. One price string everywhere. */
export default function PricingPlans({ source }: { source: "landing" | "pricing" }) {
  const { status } = useSession();
  return (
    <div className="space-y-5">
      <div className="mx-auto grid max-w-3xl items-stretch gap-5 md:grid-cols-2">
        {PLANS.map((plan) => (
          <PlanCard key={plan.id} plan={plan} source={source} authenticated={status === "authenticated"} />
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        {PRICE_STRING}.{" "}
        <Link href={EXAMPLE_PATH} className="underline hover:text-foreground">See a full example</Link>
        {" · "}
        <Link href="/refunds" className="underline hover:text-foreground">Refund policy</Link>
        {" · "}
        <Link href="/trust" className="underline hover:text-foreground">Who runs NovaPivots</Link>
      </p>
      <p className="text-center text-sm">
        <Link href="/hardship" className="text-muted-foreground underline hover:text-foreground">
          {HARDSHIP_LINK_COPY}
        </Link>
      </p>
    </div>
  );
}

function PlanCard({ plan, source, authenticated }: { plan: Plan; source: string; authenticated: boolean }) {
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
        {plan.id === "pass" && <p className="col-span-2 text-xs leading-relaxed text-muted-foreground">{PRICE_STRING}</p>}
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
      <CardFooter className="flex-col items-stretch">
        {plan.id === "free" ? (
          <Button asChild variant="outline" className="w-full">
            <Link href={authenticated ? "/app" : "/plan"}>{authenticated ? "Go to my plan" : plan.cta}</Link>
          </Button>
        ) : (
          <BuyPassButton source={source} label={plan.cta} />
        )}
      </CardFooter>
    </Card>
  );
}
