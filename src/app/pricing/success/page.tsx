"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RECEIPT_NOTE } from "@/lib/pricing";
import type { PassInfo } from "@/lib/pass";

/**
 * After Stripe Checkout. The webhook grants the pass, which can take a few seconds, so this
 * page waits for it. Shows the approved receipt line about one-click refunds.
 */
export default function PurchaseSuccessPage() {
  const params = useSearchParams();
  const previewId = params.get("preview");
  const [pass, setPass] = useState<PassInfo | null>(null);
  const [waited, setWaited] = useState(0);

  useEffect(() => {
    let stop = false;
    let tries = 0;
    const poll = async () => {
      const r = await fetch("/api/passes", { cache: "no-store" }).catch(() => null);
      const d = r?.ok ? await r.json() : null;
      if (stop) return;
      if (d?.pass?.active) {
        setPass(d.pass);
        posthog.capture("paid", { from_preview: Boolean(previewId) });
        return;
      }
      tries += 1;
      setWaited(tries);
      if (tries < 20) setTimeout(poll, 2000);
    };
    poll();
    return () => {
      stop = true;
    };
  }, [previewId]);

  return (
    <main className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
      {pass ? (
        <>
          <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
          <h1 className="mt-4 text-2xl font-semibold text-foreground">Your Transition Pass is active</h1>
          <p className="mt-2 text-muted-foreground">
            Until {pass.endsAt ? new Date(pass.endsAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "the end of your pass"}.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild><Link href={previewId ? `/agreement/${previewId}` : "/agreement"}>See my whole agreement</Link></Button>
            {pass.passId && <Button asChild variant="outline"><Link href={`/brief/${pass.passId}`}>My lawyer-ready brief</Link></Button>}
          </div>
        </>
      ) : (
        <>
          <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden />
          <h1 className="mt-4 text-xl font-semibold text-foreground">Confirming your payment…</h1>
          {waited >= 20 && (
            <p className="mt-2 text-sm text-muted-foreground">
              This is taking longer than usual. Your pass will appear on your profile shortly; if it doesn&apos;t, contact us.
            </p>
          )}
        </>
      )}
      <p className="mt-10 text-sm text-muted-foreground">{RECEIPT_NOTE}</p>
    </main>
  );
}
