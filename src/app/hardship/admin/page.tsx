"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Req = { id: string; email: string; note: string | null; status: string; createdAt: string; decidedBy: string | null };
type Cap = { month: string; paidPasses: number; hardshipGranted: number; cap: number; remaining: number };

/** /hardship/admin: founder-only decisions on hardship requests (ADMIN_EMAILS). */
export default function HardshipAdminPage() {
  const [data, setData] = useState<{ requests: Req[]; cap: Cap } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/hardship/admin", { cache: "no-store" })
      .then(async (r) => (r.ok ? setData(await r.json()) : setError("Not available.")))
      .catch(() => setError("Not available."));
  }, []);
  useEffect(load, [load]);

  async function decide(id: string, decision: string) {
    setBusy(id);
    const res = await fetch(`/api/hardship/admin/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) setError(d.error ?? "Failed.");
    else if (d.capReached) setError("This month's cap is reached; the request was waitlisted.");
    setBusy(null);
    load();
  }

  if (error && !data) return <main className="mx-auto max-w-3xl px-4 py-10"><Alert variant="info"><AlertDescription>{error}</AlertDescription></Alert></main>;
  if (!data) return null;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Hardship requests"
        description={`${data.cap.month}: ${data.cap.hardshipGranted} granted of a cap of ${data.cap.cap} (20, or 10% of ${data.cap.paidPasses} paid passes). ${data.cap.remaining} left.`}
      />
      {error && <Alert variant="warning" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
      <ul className="space-y-3">
        {data.requests.map((r) => (
          <li key={r.id} className="rounded-xl border border-border bg-card p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-foreground">{r.email}</span>
              <Badge variant={r.status === "granted" ? "success" : r.status === "pending" ? "default" : "neutral"}>{r.status}</Badge>
            </div>
            {r.note && <p className="mt-1 text-foreground">{r.note}</p>}
            <p className="mt-1 text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleString()}{r.decidedBy ? ` · decided by ${r.decidedBy}` : ""}</p>
            {(r.status === "pending" || r.status === "waitlist") && (
              <div className="mt-3 flex gap-2">
                <Button size="sm" disabled={busy === r.id} onClick={() => decide(r.id, "granted")}>Grant 90-day pass</Button>
                <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => decide(r.id, "waitlist")}>Waitlist</Button>
                <Button size="sm" variant="ghost" disabled={busy === r.id} onClick={() => decide(r.id, "declined")}>Decline</Button>
              </div>
            )}
          </li>
        ))}
        {data.requests.length === 0 && <li className="text-sm text-muted-foreground">No requests.</li>}
      </ul>
    </main>
  );
}
