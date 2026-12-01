"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import AgreementUpload from "@/components/severance/AgreementUpload";
import BuyPassButton from "@/components/pricing/BuyPassButton";
import type { Eligibility, PreviewConfig, PreviewSummary } from "@/lib/severance/types";

type Data = { config: PreviewConfig; eligibility: Eligibility | null; previews: PreviewSummary[] };

const REASONS: Record<string, string> = {
  ENCRYPTION_NOT_CONFIGURED: "Agreement uploads are turned off right now.",
  AI_NOT_CONFIGURED: "Agreement uploads are turned off right now.",
  TURNSTILE_NOT_CONFIGURED: "Agreement uploads are turned off right now.",
  SPEND_PAUSED: "Previews are paused for the rest of today. Please try again tomorrow.",
  NOT_VERIFIED: "Verify your email address to upload an agreement.",
  IP_LIMIT: "Too many uploads from this network today. Please try again tomorrow.",
  PASS_LIMIT: "You've uploaded the most agreements one pass covers. Delete one to upload another.",
};

const STATUS: Record<string, string> = {
  processing: "Reading…",
  assembling: "Checking…",
  ready: "Ready",
  rejected: "Not an employment document",
  failed: "Didn't finish",
};

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");

/** /agreement: upload an agreement for the free preview (or, with a pass, more agreements) and list the ones uploaded. */
export default function AgreementPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/previews", { cache: "no-store" })
      .then(async (r) => (r.ok ? setData(await r.json()) : setError("We couldn't load your agreements. Please refresh.")))
      .catch(() => setError("We couldn't load your agreements. Please refresh."));
  }, []);

  const elig = data?.eligibility;
  const usedFree = elig?.reason === "FREE_PREVIEW_USED";

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Your agreement"
        title="See what your agreement says"
        description="Upload your severance or separation agreement. The free preview shows every date in it and explains two clauses in full, quoting your agreement's own words."
      />

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {!data && !error && <Skeleton className="h-64 w-full" />}

      {data && data.previews.length > 0 && (
        <section aria-labelledby="my-agreements" className="mb-8">
          <h2 id="my-agreements" className="mb-3 text-base font-semibold text-foreground">Your agreements</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {data.previews.map((p) => (
              <li key={p.id}>
                <Link href={`/agreement/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-accent">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="truncate text-sm text-foreground">{p.fileName ?? "Agreement"}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                    {day(p.createdAt)}
                    <Badge variant={p.status === "ready" ? "success" : p.status === "failed" || p.status === "rejected" ? "warning" : "neutral"}>
                      {STATUS[p.status] ?? p.status}
                    </Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && (
        <section aria-labelledby="upload-heading" className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 id="upload-heading" className="mb-4 text-base font-semibold text-foreground">
            {elig?.free === false ? "Upload an agreement" : "Upload for a free preview"}
          </h2>
          {!data.config.enabled ? (
            <Alert variant="info">
              <AlertDescription>{REASONS[data.config.disabledReason ?? ""] ?? "Agreement uploads are turned off right now."}</AlertDescription>
            </Alert>
          ) : usedFree ? (
            <div className="space-y-4">
              <p className="text-sm text-foreground">
                Your free preview is used.{" "}
                {elig?.existingPreviewId && (
                  <Link href={`/agreement/${elig.existingPreviewId}`} className="font-medium text-primary underline">See your preview</Link>
                )}
              </p>
              <BuyPassButton source="agreement-list" previewId={elig?.existingPreviewId ?? null} className="sm:max-w-sm" />
            </div>
          ) : elig && !elig.canCreate ? (
            <Alert variant="info">
              <AlertDescription>{REASONS[elig.reason ?? ""] ?? "You can't upload right now."}</AlertDescription>
            </Alert>
          ) : (
            <AgreementUpload config={data.config} free={elig?.free !== false} />
          )}
        </section>
      )}
    </main>
  );
}
