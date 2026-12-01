/**
 * Browser side of the agreement upload. Files go up in chunks of at most `chunkBytes`
 * (3 MB by default) because Vercel Functions accept at most 4.5 MB per request; the backend
 * reassembles, encrypts and checks the file, then extracts it in the background.
 */
import type { PreviewView } from "./types";

export class UploadError extends Error {
  constructor(public code: string, message: string, public existingPreviewId?: string | null) {
    super(message);
  }
}

async function readError(res: Response): Promise<UploadError> {
  const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string; existingPreviewId?: string };
  return new UploadError(data.code ?? `HTTP_${res.status}`, data.error ?? "Something went wrong. Please try again.", data.existingPreviewId);
}

export type UploadProgress = { phase: "starting" | "uploading" | "checking"; fraction: number };

export async function uploadAgreement(
  file: File,
  opts: { consentVersion: string; turnstileToken: string | null; onProgress?: (p: UploadProgress) => void },
): Promise<string> {
  opts.onProgress?.({ phase: "starting", fraction: 0 });
  const start = await fetch("/api/previews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: file.name,
      size: file.size,
      consentVersion: opts.consentVersion,
      consent: true,
      turnstileToken: opts.turnstileToken,
    }),
  });
  if (!start.ok) throw await readError(start);
  const { previewId, chunkBytes, chunkCount } = (await start.json()) as { previewId: string; chunkBytes: number; chunkCount: number };

  for (let i = 0; i < chunkCount; i++) {
    const part = file.slice(i * chunkBytes, Math.min(file.size, (i + 1) * chunkBytes));
    let attempt = 0;
    for (;;) {
      const res = await fetch(`/api/previews/${previewId}/chunks/${i}`, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream" },
        body: await part.arrayBuffer(),
      });
      if (res.ok) break;
      if (++attempt >= 3 || res.status < 500) throw await readError(res);
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
    opts.onProgress?.({ phase: "uploading", fraction: (i + 1) / chunkCount });
  }

  opts.onProgress?.({ phase: "checking", fraction: 1 });
  const done = await fetch(`/api/previews/${previewId}/complete`, { method: "POST" });
  if (!done.ok) throw await readError(done);
  return previewId;
}

const PENDING = new Set(["uploading", "assembling", "processing"]);

/** Polls until extraction finishes (or fails). Extraction usually takes 20–90 seconds. */
export async function waitForPreview(id: string, signal?: AbortSignal, intervalMs = 3000): Promise<PreviewView> {
  for (;;) {
    if (signal?.aborted) throw new UploadError("ABORTED", "Stopped.");
    const res = await fetch(`/api/previews/${id}`, { cache: "no-store", signal });
    if (!res.ok) throw await readError(res);
    const view = (await res.json()) as PreviewView;
    if (!PENDING.has(view.status)) return view;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}

/** Accepts PDF and Word files by extension and type; the server checks the bytes again. */
export function acceptableFile(file: File, maxBytes: number): string | null {
  const name = file.name.toLowerCase();
  const okType = name.endsWith(".pdf") || name.endsWith(".docx")
    || file.type === "application/pdf"
    || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (!okType) return "Upload a PDF or a Word (.docx) file.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > maxBytes) return `Files can be up to ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  return null;
}
