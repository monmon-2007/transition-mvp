"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { refundDaysLeft, type PassInfo } from "@/lib/pass";
import { PRICE_STRING, RECEIPT_NOTE } from "@/lib/pricing";
import BuyPassButton from "./BuyPassButton";

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "");

/** Loads the signed-in user's pass; shared by the pass card and "Your controls". */
export function usePass() {
  const [pass, setPass] = useState<PassInfo | null>(null);
  const [checkoutEnabled, setCheckoutEnabled] = useState(false);
  const reload = () =>
    fetch("/api/passes", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setPass(d.pass);
          setCheckoutEnabled(Boolean(d.checkoutEnabled));
        }
      })
      .catch(() => {});
  useEffect(() => {
    reload();
  }, []);
  return { pass, checkoutEnabled, reload, setPass };
}

/** One click, no questions (report edge 4). The optional reason is asked only after the refund is done. */
export function RefundButton({ pass, onRefunded }: { pass: PassInfo; onRefunded: (p: PassInfo) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!pass.refundEligible || !pass.passId) return null;
  async function refund() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/passes/${pass.passId}/refund`, { method: "POST" });
    const d = await res.json().catch(() => ({}));
    if (res.ok) onRefunded(d.pass);
    else setError(d.error ?? "The refund didn't go through. Please try again.");
    setBusy(false);
  }
  const days = refundDaysLeft(pass);
  return (
    <div className="space-y-2">
      <Button variant="outline" onClick={refund} disabled={busy}>
        {busy && <Loader2 className="animate-spin" aria-hidden />} Refund my ${pass.amountCents ? (pass.amountCents / 100).toFixed(0) : "59"} in full
      </Button>
      <p className="text-xs text-muted-foreground">
        {days !== null ? `Available for ${days === 0 ? "less than a day" : `${days} more day${days === 1 ? "" : "s"}`}. ` : ""}
        No questions asked.
      </p>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function RefundReason() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <p className="text-xs text-muted-foreground">Thanks for telling us.</p>;
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim()) {
          await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ feedbackText: text.trim().slice(0, 2000), contextPage: "refund-reason" }) }).catch(() => {});
        }
        setSent(true);
      }}
    >
      <label htmlFor="refund-reason" className="text-sm text-foreground">If you&apos;d like to, tell us why (optional).</label>
      <Textarea id="refund-reason" rows={2} value={text} onChange={(e) => setText(e.target.value)} />
      <Button type="submit" size="sm" variant="ghost">{text.trim() ? "Send" : "Skip"}</Button>
    </form>
  );
}

/** The pass on the profile page: status, dates, the refund button and the receipt note. */
export default function PassCard() {
  const { pass, checkoutEnabled, setPass } = usePass();
  const [justRefunded, setJustRefunded] = useState(false);
  if (!pass) return null;
  return (
    <section aria-labelledby="pass-heading" className="space-y-4 rounded-2xl border border-border bg-card p-6">
      <h2 id="pass-heading" className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <Ticket className="size-5 text-primary" aria-hidden /> Transition Pass
      </h2>
      {justRefunded && (
        <Alert variant="success"><AlertDescription>Your refund is on its way. {RECEIPT_NOTE.replace(/^Changed your mind\? /, "")}</AlertDescription></Alert>
      )}
      {pass.active ? (
        <>
          <p className="text-sm text-foreground">Active until {day(pass.endsAt)}. It never renews or charges you again.</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="sm"><Link href="/agreement">My agreement</Link></Button>
            {pass.passId && <Button asChild size="sm" variant="outline"><Link href={`/brief/${pass.passId}`}>Lawyer-ready brief</Link></Button>}
          </div>
          <RefundButton pass={pass} onRefunded={(p) => { setPass(p); setJustRefunded(true); }} />
          {pass.refundEligible && <p className="text-xs text-muted-foreground">{RECEIPT_NOTE}</p>}
        </>
      ) : pass.status === "refunded" ? (
        <>
          <p className="text-sm text-foreground">Refunded on {day(pass.refundedAt)}.</p>
          {justRefunded && <RefundReason />}
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {pass.status === "expired" ? `Your pass ended on ${day(pass.endsAt)}.` : "You don't have a pass."} {PRICE_STRING}.
          </p>
          {checkoutEnabled && <BuyPassButton source="profile" className="sm:max-w-sm" />}
        </>
      )}
    </section>
  );
}
