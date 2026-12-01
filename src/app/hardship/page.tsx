"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { HARDSHIP_LINK_COPY } from "@/lib/pricing";
import { HARDSHIP_AUTO_REPLY } from "@/lib/severance/copy";

type Request = { id: string; status: string; createdAt: string };

const STATUS_TEXT: Record<string, string> = {
  pending: HARDSHIP_AUTO_REPLY,
  waitlist: "You're on the waitlist for next month's free passes. We'll email you when one is available.",
  granted: "Your free pass is active. It works like a paid pass for 90 days.",
  declined: "We couldn't grant a free pass this time. Your deadline plan stays free.",
};

/** /hardship: ask for a free pass (report edge 15). Self-attested; no documents are ever requested. */
export default function HardshipPage() {
  const { data: session } = useSession();
  const [existing, setExisting] = useState<Request | null | undefined>(undefined);
  const [note, setNote] = useState("");
  const [cantAfford, setCantAfford] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/hardship", { cache: "no-store" })
      .then(async (r) => setExisting(r.status === 200 ? await r.json() : null))
      .catch(() => setExisting(null));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    const res = await fetch("/api/hardship", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: note.trim() || null, cantAfford }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setExisting(data as Request);
    else setError(data.error ?? "Something went wrong. Please try again.");
    setSending(false);
  }

  const open = existing && (existing.status === "pending" || existing.status === "waitlist" || existing.status === "granted");

  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow="Free pass" title="Ask for a free Transition Pass" description={HARDSHIP_LINK_COPY} />
      {existing === undefined ? null : open ? (
        <Alert variant={existing!.status === "granted" ? "success" : "info"}>
          <AlertDescription>{STATUS_TEXT[existing!.status]}</AlertDescription>
        </Alert>
      ) : (
        <form onSubmit={submit} className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-foreground">Email</p>
            <p className="text-sm text-muted-foreground">{session?.user?.email ?? "Your account's email"}</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="hardship-note" className="text-sm font-medium text-foreground">Your situation in a line (optional)</label>
            <Input id="hardship-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="For example: laid off in October, no severance" />
          </div>
          <div className="flex items-start gap-3">
            <Checkbox id="cant-afford" checked={cantAfford} onCheckedChange={(v) => setCantAfford(v === true)} className="mt-0.5" />
            <label htmlFor="cant-afford" className="text-sm text-foreground">I can&apos;t afford the pass right now</label>
          </div>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <Button type="submit" disabled={!cantAfford || sending}>
            {sending && <Loader2 className="animate-spin" aria-hidden />} Send my request
          </Button>
          <p className="text-xs text-muted-foreground">We never ask for proof such as unemployment documents.</p>
        </form>
      )}
    </main>
  );
}
