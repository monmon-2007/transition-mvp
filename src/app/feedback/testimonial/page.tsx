"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { TESTIMONIAL_CONSENT } from "@/lib/severance/copy";

type Mine = {
  id: string; originalText: string; displayText: string; displayName: string | null; consentGiven: boolean;
  needsApproval: boolean; published: boolean; disclosure: string | null; withdrawnAt: string | null;
};

/**
 * /feedback/testimonial: the day-10 request lands here (report edge 16). Any answer is welcome,
 * positive or not; consent to publish is a separate, unticked, versioned checkbox.
 */
export default function TestimonialPage() {
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);

  const load = () =>
    fetch("/api/testimonials/mine", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { testimonials: [] }))
      .then((d) => setMine(d.testimonials ?? []))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    const res = await fetch("/api/testimonials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, displayName: name.trim() || null, consentToPublish: consent }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setSent(true);
      setText("");
      load();
    } else setError(d.error ?? "Something went wrong. Please try again.");
    setSending(false);
  }

  async function act(id: string, action: "approve" | "withdraw") {
    await fetch(`/api/testimonials/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    load();
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow="Your feedback" title="How has NovaPivots helped, or not?" description="Tell us what worked and what didn't. Critical answers help us most." />
      {sent ? (
        <Alert variant="success" className="mb-8"><AlertDescription>Thank you. We read every answer.</AlertDescription></Alert>
      ) : (
        <form onSubmit={submit} className="mb-10 space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="space-y-1.5">
            <label htmlFor="t-text" className="text-sm font-medium text-foreground">Your experience</label>
            <Textarea id="t-text" rows={6} value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="t-name" className="text-sm font-medium text-foreground">Name to show (optional)</label>
            <Input id="t-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="First name and last initial, like Maria G." />
          </div>
          <div className="flex items-start gap-3">
            <Checkbox id="t-consent" checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
            <label htmlFor="t-consent" className="text-sm leading-relaxed text-foreground">{TESTIMONIAL_CONSENT}</label>
          </div>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <Button type="submit" disabled={sending || text.trim().length < 3}>
            {sending && <Loader2 className="animate-spin" aria-hidden />} Send
          </Button>
        </form>
      )}

      {mine.length > 0 && (
        <section aria-labelledby="mine-heading" className="space-y-3">
          <h2 id="mine-heading" className="text-base font-semibold text-foreground">What you&apos;ve sent</h2>
          {mine.map((t) => (
            <div key={t.id} className="rounded-xl border border-border bg-card p-4 text-sm">
              <p className="text-foreground">&ldquo;{t.displayText}&rdquo;</p>
              {t.displayText !== t.originalText && <p className="mt-1 text-xs text-muted-foreground">Shortened or corrected from what you wrote.</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant={t.published ? "success" : "neutral"}>{t.published ? "Published" : t.consentGiven ? "Not published yet" : "Private"}</Badge>
                {t.disclosure && <span className="text-xs text-muted-foreground">Shown with: {t.disclosure}</span>}
              </div>
              <div className="mt-3 flex gap-2">
                {t.needsApproval && <Button size="sm" onClick={() => act(t.id, "approve")}>Approve this version</Button>}
                {t.consentGiven && <Button size="sm" variant="outline" onClick={() => act(t.id, "withdraw")}>Withdraw permission to publish</Button>}
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
