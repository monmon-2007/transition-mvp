"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Download, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { clearUserLocalStorage } from "@/lib/userStorage";
import { DELETION_CONFIRMATION } from "@/lib/severance/copy";
import { RefundButton, usePass } from "@/components/pricing/PassCard";

/**
 * "Your controls" (report edge 14): download everything (free, unlimited) and delete
 * everything after typing DELETE. When the pass is inside its 14-day window, the refund is
 * offered first.
 */
export default function YourControls() {
  const { pass, setPass } = usePass();
  const [confirm, setConfirm] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function deleteEverything() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/me/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error ?? "We couldn't delete your account. Please try again or email us.");
      setBusy(false);
      return;
    }
    setDone(true);
    clearUserLocalStorage();
    setTimeout(() => signOut({ callbackUrl: "/" }), 6000);
  }

  if (done) {
    return (
      <section className="rounded-2xl border border-border bg-card p-6">
        <Alert variant="success"><AlertDescription>{DELETION_CONFIRMATION}</AlertDescription></Alert>
      </section>
    );
  }

  return (
    <section aria-labelledby="controls-heading" className="space-y-5 rounded-2xl border border-border bg-card p-6">
      <h2 id="controls-heading" className="text-lg font-semibold text-foreground">Your controls</h2>
      <div className="space-y-2">
        <p className="text-sm text-foreground">Download everything we hold about you: your profile, deadlines with their sources, what we pulled from your agreements, the files we still keep, your purchases and who else processes your data.</p>
        <Button asChild variant="outline">
          <a href="/api/me/export" download><Download aria-hidden /> Download my data</a>
        </Button>
      </div>
      <div className="space-y-3 border-t border-border pt-5">
        <p className="text-sm text-foreground">
          Delete your account and everything in it. See the <Link href="/privacy/health-data" className="underline">consumer health data policy</Link> for what this covers.
        </p>
        {!open ? (
          <Button variant="outline" onClick={() => setOpen(true)}><Trash2 aria-hidden /> Delete everything</Button>
        ) : (
          <div className="space-y-3 rounded-lg border border-destructive/30 p-4">
            {pass?.refundEligible && (
              <div className="space-y-2">
                <p className="text-sm text-foreground">Your pass is still inside its 14-day refund window. Refund it first so you get your money back:</p>
                <RefundButton pass={pass} onRefunded={setPass} />
              </div>
            )}
            <label htmlFor="delete-confirm" className="block text-sm text-foreground">Type DELETE to confirm. This can&apos;t be undone.</label>
            <Input id="delete-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <div className="flex gap-2">
              <Button variant="destructive" disabled={confirm !== "DELETE" || busy} onClick={deleteEverything}>
                {busy && <Loader2 className="animate-spin" aria-hidden />} Delete everything
              </Button>
              <Button variant="ghost" onClick={() => { setOpen(false); setConfirm(""); }}>Not now</Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
