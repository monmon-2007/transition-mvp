"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

type T = {
  id: string; originalText: string; displayText: string; displayName: string | null; consentGiven: boolean;
  published: boolean; publishable: boolean; disclosure: string | null; incentive: string; createdAt: string;
};

/**
 * /feedback/testimonial/admin: founder-only (ADMIN_EMAILS). Edits are for length and typos
 * only, with cuts marked "[...]"; an edit unpublishes the quote until its author re-approves.
 */
export default function TestimonialAdminPage() {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    fetch("/api/testimonials/admin", { cache: "no-store" })
      .then(async (r) => (r.ok ? setItems((await r.json()).testimonials) : setError("Not available.")))
      .catch(() => setError("Not available."));
  }, []);
  useEffect(load, [load]);

  async function act(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/testimonials/admin/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) setError((await res.json().catch(() => ({}))).error ?? "Failed.");
    load();
  }

  if (error && !items) return <main className="mx-auto max-w-3xl px-4 py-10"><Alert variant="info"><AlertDescription>{error}</AlertDescription></Alert></main>;
  if (!items) return null;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title="Testimonials" description="Publish every consented testimonial, critical ones included. Never write, combine or rate them." />
      {error && <Alert variant="warning" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
      <ul className="space-y-4">
        {items.map((t) => (
          <li key={t.id} className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant={t.published ? "success" : "neutral"}>{t.published ? "published" : "not published"}</Badge>
              <Badge variant="outline">{t.consentGiven ? "consent given" : "no consent"}</Badge>
              <Badge variant="outline">{t.incentive}</Badge>
              {t.disclosure && <span className="text-xs text-muted-foreground">{t.disclosure}</span>}
            </div>
            <p className="text-xs text-muted-foreground">Original: {t.originalText}</p>
            <Textarea rows={3} value={drafts[t.id] ?? t.displayText} onChange={(e) => setDrafts({ ...drafts, [t.id]: e.target.value })} aria-label="Display text" />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={(drafts[t.id] ?? t.displayText) === t.displayText} onClick={() => act(t.id, { action: "edit", displayText: drafts[t.id] })}>
                Save edit (asks the author to approve)
              </Button>
              {t.published ? (
                <Button size="sm" variant="ghost" onClick={() => act(t.id, { action: "unpublish" })}>Unpublish</Button>
              ) : (
                <Button size="sm" disabled={!t.publishable} onClick={() => act(t.id, { action: "publish" })}>Publish</Button>
              )}
            </div>
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-muted-foreground">None yet.</li>}
      </ul>
    </main>
  );
}
