"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import posthog from "posthog-js";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BUY_BUTTON_NOTE, PAYMENTS_BY_STRIPE } from "@/lib/pricing";
import { cn } from "@/lib/utils";

/**
 * Starts Stripe-hosted Checkout for the pass. The approved refund line sits next to every buy
 * button (report edge 4). Signed-out visitors are sent to sign up first and brought back.
 */
export default function BuyPassButton({
  source,
  previewId,
  label = "Get the Transition Pass",
  className,
  size = "md",
  showNote = true,
}: {
  source: string;
  previewId?: string | null;
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  showNote?: boolean;
}) {
  const { status } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function buy() {
    if (status !== "authenticated") {
      const next = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/pricing";
      window.location.href = `/login?mode=register&next=${encodeURIComponent(next)}`;
      return;
    }
    setLoading(true);
    setError(null);
    posthog.capture("checkout_started", { plan: "pass", source, from_preview: Boolean(previewId) });
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pass", previewId: previewId ?? undefined }),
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
    <div className={cn("space-y-2", className)}>
      <Button className="w-full" size={size} onClick={buy} disabled={loading}>
        {loading ? <Loader2 className="animate-spin" aria-hidden /> : <Lock aria-hidden />}
        {loading ? "Opening checkout…" : label}
      </Button>
      {showNote && (
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          {BUY_BUTTON_NOTE} <span className="block">{PAYMENTS_BY_STRIPE}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
