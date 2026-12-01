"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, Loader2, Printer, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AgreementPreviewView from "@/components/severance/AgreementPreviewView";
import Locator from "@/components/severance/Locator";
import BarReferralBox from "@/components/severance/BarReferralBox";
import { stateFromText } from "@/lib/severance/barReferral";
import { waitForPreview } from "@/lib/severance/upload";
import type { PreviewView } from "@/lib/severance/types";
import type { PassInfo } from "@/lib/pass";

const PENDING = new Set(["uploading", "assembling", "processing"]);

/** /agreement/{id}: the preview (free) or full explanation, Find in my agreement and the brief link (pass). */
export default function AgreementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const [view, setView] = useState<PreviewView | null>(null);
  const [pass, setPass] = useState<PassInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const cancelled = search.get("checkout") === "cancelled";

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const v = await waitForPreview(id, signal);
      setView(v);
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : "We couldn't load this agreement.");
    }
  }, [id]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/previews/${id}`, { cache: "no-store", signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "We couldn't load this agreement.");
        const v = (await r.json()) as PreviewView;
        setView(v);
        if (PENDING.has(v.status)) load(ctrl.signal);
      })
      .catch((e) => !ctrl.signal.aborted && setError(e.message));
    fetch("/api/passes", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setPass(d.pass))
      .catch(() => {});
    return () => ctrl.abort();
  }, [id, load]);

  async function remove() {
    if (!window.confirm("Delete this agreement's file and everything we pulled from it now? This can't be undone.")) return;
    setDeleting(true);
    const res = await fetch(`/api/previews/${id}`, { method: "DELETE" });
    if (res.ok || res.status === 204) router.push("/agreement");
    else {
      setDeleting(false);
      setError("We couldn't delete it. Please try again.");
    }
  }

  const state = stateFromText(view?.header?.governingLaw);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/agreement" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Your agreements
        </Link>
        <div className="flex flex-wrap gap-2">
          {pass?.active && pass.passId && view?.status === "ready" && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/brief/${pass.passId}`}><Printer aria-hidden /> Lawyer-ready brief</Link>
            </Button>
          )}
          {view && view.status !== "deleted" && (
            <Button variant="ghost" size="sm" onClick={remove} disabled={deleting}>
              {deleting ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />} Delete
            </Button>
          )}
        </div>
      </div>

      {cancelled && (
        <Alert variant="warning" className="mb-6">
          <AlertDescription>Checkout was cancelled and you weren&apos;t charged.</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!view && !error && <Skeleton className="h-96 w-full" />}

      {view && PENDING.has(view.status) && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-14 text-center" aria-live="polite">
          <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
          <p className="font-medium text-foreground">Reading your agreement</p>
          <p className="max-w-sm text-sm text-muted-foreground">This usually takes under two minutes. You can leave this page; your preview will be here when you come back.</p>
        </div>
      )}

      {view && (view.status === "failed" || view.status === "rejected") && (
        <Alert variant="warning">
          <AlertDescription className="space-y-2">
            <p>{view.failureMessage ?? "We couldn't read this agreement."}</p>
            <Link href="/agreement" className="font-medium underline">Upload a file</Link>
          </AlertDescription>
        </Alert>
      )}

      {view && view.status === "deleted" && (
        <Alert variant="info"><AlertDescription>This agreement was deleted.</AlertDescription></Alert>
      )}

      {view && view.status === "ready" && view.access === "none" && (
        <Alert variant="info">
          <AlertDescription className="flex items-center gap-2">
            <FileText className="size-4" aria-hidden /> What we pulled from this agreement has been deleted on schedule. Upload it again to see it.
          </AlertDescription>
        </Alert>
      )}

      {view && view.status === "ready" && view.access !== "none" && (
        <div className="space-y-10">
          <AgreementPreviewView view={view} />
          {view.access === "full" && <Locator previewId={view.id} state={state} />}
          <BarReferralBox initialState={state} />
          {view.rawDeleteAfter && !view.fileDeleted && (
            <p className="text-xs text-muted-foreground">
              We delete the file on {new Date(view.rawDeleteAfter).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}, or now if you click Delete.
            </p>
          )}
        </div>
      )}
    </main>
  );
}
