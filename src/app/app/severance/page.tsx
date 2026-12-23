"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Circle, Copy, FileText, Loader2, Printer, Upload } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/DashboardContext";
import type { NegotiationAnswers, NegotiationContext } from "@/app/api/generate-negotiation-email/route";
import SeveranceClauseExplainer from "@/components/severance/SeveranceClauseExplainer";
import BuyPassButton from "@/components/pricing/BuyPassButton";
import { usePass } from "@/components/pricing/PassCard";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ITEMS_SOMETIMES_DISCUSSED } from "@/lib/severance/clauseLibrary";
import { NOT_A_SUBSTITUTE } from "@/lib/severance/copy";
import type { PreviewSummary } from "@/lib/severance/types";

const OPTIONS: Record<keyof Omit<NegotiationAnswers, "goals">, { label: string; values: [string, string][] }> = {
  tenure: { label: "How long were you at the company?", values: [["<1 year", "Less than a year"], ["1-2 years", "1–2 years"], ["2-5 years", "2–5 years"], ["5-10 years", "5–10 years"], ["10+ years", "10+ years"]] },
  layoffType: { label: "Was this part of a broader layoff?", values: [["company-wide", "Part of a broader layoff"], ["targeted", "An individual or small-group separation"], ["unsure", "Not sure"]] },
  hrConversation: { label: "Have you talked with HR about the terms?", values: [["not-yet", "Not yet"], ["open", "Yes, they seemed open to discussing them"], ["said-final", "Yes, they said the terms are final"]] },
};

const GOALS: [string, string][] = [
  ["additional-weeks", "The amount or timing of severance pay"],
  ["extended-benefits", "Health coverage or COBRA premiums"],
  ["non-compete-removal", "The scope of a non-compete"],
  ["positive-reference", "A reference or rehire-eligible status"],
  ["other", "Something else in the terms"],
];

const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/**
 * /app/severance: the hub for the user's agreement. Links to the agreement preview or full
 * explanation and the lawyer-ready brief, explains the terms saved in the intake, and (with a
 * pass) drafts a polite email to HR. Informational only: no assessment of the user's case.
 */
export default function SeverancePage() {
  const { intake } = useDashboard();
  const { pass } = usePass();
  const [previews, setPreviews] = useState<PreviewSummary[] | null>(null);
  const [answers, setAnswers] = useState<NegotiationAnswers>({ tenure: "", layoffType: "", hrConversation: "", goals: [] });
  const [email, setEmail] = useState("");
  const [disclaimer, setDisclaimer] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/previews", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { previews: [] }))
      .then((d) => setPreviews(d.previews ?? []))
      .catch(() => setPreviews([]));
  }, []);

  const complete = answers.tenure && answers.layoffType && answers.hrConversation && answers.goals.length > 0;
  const signBy = intake?.severanceSignDeadline && /^\d{4}-\d{2}-\d{2}$/.test(intake.severanceSignDeadline) ? intake.severanceSignDeadline : null;

  async function draft() {
    if (!intake || !complete) return;
    setGenerating(true);
    setError(null);
    const context: NegotiationContext = {
      company: intake.employer ?? null,
      role: intake.jobTitle ?? null,
      severanceAmount: intake.severanceAmount ?? null,
      severancePaymentType: intake.severancePaymentType ?? null,
      severanceSignDeadline: intake.severanceSignDeadline ?? null,
      releaseRequired: intake.releaseRequired ?? null,
      nonCompete: intake.nonCompete ?? null,
      governingLaw: intake.governingLaw ?? null,
    };
    try {
      const res = await fetch("/api/generate-negotiation-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ context, answers }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.message ?? d.error ?? "Something went wrong. Please try again.");
      setEmail(d.email ?? "");
      setDisclaimer(d.disclaimer ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
    setGenerating(false);
  }

  const ready = (previews ?? []).filter((p) => p.status === "ready");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Severance"
        title="Your severance agreement"
        description="What your agreement says, in its own words, and questions to bring to a lawyer."
        actions={pass?.active && pass.passId ? (
          <Button asChild variant="outline"><Link href={`/brief/${pass.passId}`}><Printer aria-hidden /> Lawyer-ready brief</Link></Button>
        ) : undefined}
      />

      {signBy && (
        <Alert variant="info">
          <AlertDescription>Your sign-by date on file is {fmt(signBy)}. Confirm it against your agreement.</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your agreement</CardTitle>
          <CardDescription>
            {ready.length > 0
              ? pass?.active ? "Every clause is unlocked while your pass is active." : "Your free preview shows every date and two clauses in full."
              : "Upload it to see every date it contains and two clauses explained, free."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {ready.map((p) => (
            <Link key={p.id} href={`/agreement/${p.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-sm hover:bg-accent">
              <span className="flex min-w-0 items-center gap-2"><FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden /><span className="truncate">{p.fileName ?? "Agreement"}</span></span>
              <Badge variant="success">Open</Badge>
            </Link>
          ))}
          <Button asChild variant={ready.length ? "outline" : "primary"}>
            <Link href="/agreement"><Upload aria-hidden /> {ready.length ? "Upload another document" : "Upload my agreement"}</Link>
          </Button>
        </CardContent>
      </Card>

      <SeveranceClauseExplainer intake={intake} hasPass={Boolean(pass?.active)} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Draft an email to HR</CardTitle>
          <CardDescription>A polite, editable draft about the terms you want to discuss. You decide whether to send it.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!pass?.active ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Email drafting is part of the Transition Pass.</p>
              <BuyPassButton source="severance-email" className="sm:max-w-sm" />
            </div>
          ) : (
            <>
              {(Object.keys(OPTIONS) as (keyof typeof OPTIONS)[]).map((key) => (
                <fieldset key={key} className="space-y-2">
                  <legend className="text-sm font-medium text-foreground">{OPTIONS[key].label}</legend>
                  <div className="flex flex-wrap gap-2">
                    {OPTIONS[key].values.map(([value, label]) => (
                      <Button key={value} type="button" size="sm" variant={answers[key] === value ? "secondary" : "outline"} onClick={() => setAnswers({ ...answers, [key]: value })}>
                        {label}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              ))}
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-foreground">What would you like to discuss?</legend>
                {GOALS.map(([value, label]) => {
                  const on = answers.goals.includes(value);
                  return (
                    <button key={value} type="button" onClick={() => setAnswers({ ...answers, goals: on ? answers.goals.filter((g) => g !== value) : [...answers.goals, value] })}
                      className="flex w-full items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-left text-sm hover:bg-accent">
                      {on ? <CheckCircle2 className="size-4 text-primary" aria-hidden /> : <Circle className="size-4 text-muted-foreground" aria-hidden />}
                      {label}
                    </button>
                  );
                })}
              </fieldset>
              <div className="rounded-lg bg-muted/40 p-4 text-sm">
                <p className="text-foreground">{ITEMS_SOMETIMES_DISCUSSED.intro}</p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-foreground">{ITEMS_SOMETIMES_DISCUSSED.items.map((i) => <li key={i}>{i}</li>)}</ul>
                <p className="mt-1.5 text-muted-foreground">{ITEMS_SOMETIMES_DISCUSSED.outro}</p>
              </div>
              {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
              <Button onClick={draft} disabled={!complete || generating || !intake}>
                {generating && <Loader2 className="animate-spin" aria-hidden />} Draft the email
              </Button>
              {email && (
                <div className="space-y-2">
                  <Textarea rows={14} value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Draft email" />
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(email); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } }}>
                      {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copied" : "Copy"}
                    </Button>
                    {disclaimer && <p className="text-xs text-muted-foreground">{disclaimer}</p>}
                  </div>
                </div>
              )}
            </>
          )}
          <p className="text-xs text-muted-foreground">This is general information, not legal advice. {NOT_A_SUBSTITUTE}</p>
        </CardContent>
      </Card>
    </div>
  );
}
