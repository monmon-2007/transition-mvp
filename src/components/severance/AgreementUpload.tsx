"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { FileUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import AiNotice from "@/components/AiNotice";
import { NOT_A_SUBSTITUTE, UPLOAD_CONSENT, UPLOAD_CONSENT_VERSION, fill } from "@/lib/severance/copy";
import type { PreviewConfig } from "@/lib/severance/types";
import { acceptableFile, uploadAgreement, UploadError, type UploadProgress } from "@/lib/severance/upload";
import TurnstileWidget from "./TurnstileWidget";
import UploadTransparency from "./UploadTransparency";

/**
 * Upload form for the free preview (report edge 7): a PDF or Word file up to 30 pages and
 * 10 MB, a consent checkbox naming health and immigration data and the retention periods,
 * the transparency box, the Texas-style "not a substitute" line and the Turnstile check.
 */
export default function AgreementUpload({ config, free }: { config: PreviewConfig; free: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  // Each token works once, so a failed upload remounts the widget to get a new one.
  const [checkRound, setCheckRound] = useState(0);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const needsTurnstile = Boolean(config.turnstileSiteKey);
  const ready = !!file && consent && (!needsTurnstile || !!token) && !progress;

  function pick(f: File | null) {
    setError(null);
    if (!f) return setFile(null);
    const problem = acceptableFile(f, config.maxBytes);
    if (problem) {
      setFile(null);
      setError(problem);
      return;
    }
    setFile(f);
  }

  async function submit() {
    if (!file || !ready) return;
    setError(null);
    posthog.capture("preview_started", { free, kind: file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx" });
    try {
      const id = await uploadAgreement(file, { consentVersion: UPLOAD_CONSENT_VERSION, turnstileToken: token, onProgress: setProgress });
      router.push(`/agreement/${id}`);
    } catch (e) {
      setProgress(null);
      setToken(null);
      setCheckRound((n) => n + 1);
      if (e instanceof UploadError && e.code === "FREE_PREVIEW_USED" && e.existingPreviewId) {
        router.push(`/agreement/${e.existingPreviewId}`);
        return;
      }
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
  }

  const pct = progress ? Math.round((progress.phase === "checking" ? 1 : progress.fraction) * 100) : 0;

  return (
    <div className="space-y-5">
      <div
        className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-8 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files?.[0] ?? null);
        }}
      >
        <FileUp className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm text-foreground">
          {file ? <span className="font-medium">{file.name}</span> : "Your severance or separation agreement"}
        </p>
        <p className="text-xs text-muted-foreground">
          PDF or Word (.docx), up to {config.maxPages} pages and {Math.round(config.maxBytes / (1024 * 1024))} MB
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          id="agreement-file"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={!!progress}>
          {file ? "Choose a different file" : "Choose a file"}
        </Button>
      </div>

      <UploadTransparency
        modelIsCovered={config.modelIsCovered}
        paidDaysAfterPass={config.paidDaysAfterPass}
        unpaidRawDays={config.unpaidRawDays}
        unpaidExtractionDays={config.unpaidExtractionDays}
      />

      <div className="flex items-start gap-3">
        <Checkbox id="upload-consent" checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
        <label htmlFor="upload-consent" className="text-sm leading-relaxed text-foreground">
          {fill(UPLOAD_CONSENT, {
            raw_days: config.unpaidRawDays,
            extraction_days: config.unpaidExtractionDays,
            paid_days: config.paidDaysAfterPass,
          })}
        </label>
      </div>

      {needsTurnstile && config.turnstileSiteKey && (
        <TurnstileWidget key={checkRound} siteKey={config.turnstileSiteKey} onToken={setToken} />
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {progress && (
        <div className="space-y-1.5" aria-live="polite">
          <Progress value={pct} />
          <p className="text-xs text-muted-foreground">
            {progress.phase === "checking" ? "Checking the file…" : `Uploading securely… ${pct}%`}
          </p>
        </div>
      )}

      <Button onClick={submit} disabled={!ready} className="w-full sm:w-auto">
        {progress ? <Loader2 className="animate-spin" aria-hidden /> : <FileUp aria-hidden />}
        {free ? "Upload for a free preview" : "Upload and read my agreement"}
      </Button>

      <AiNotice>
        We use AI to find the dates and clauses in your agreement and quote them. It can miss or misread things, so
        check against your original. This is general information, not legal advice. {NOT_A_SUBSTITUTE}
      </AiNotice>
    </div>
  );
}
