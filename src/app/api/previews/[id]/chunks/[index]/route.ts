import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";
import { jsonError, sessionUser, unauthorized, uuidParam } from "@/lib/severance/server";

/** Largest part accepted (the backend's chunk size is 3 MB; Vercel Functions accept at most 4.5 MB). */
const MAX_PART_BYTES = 3.5 * 1024 * 1024;

export const maxDuration = 60;

/** PUT /api/previews/{id}/chunks/{index} with raw bytes: one part of an upload, relayed to the backend. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string; index: string }> }) {
  const user = await sessionUser();
  if (!user) return unauthorized();
  const p = await params;
  const id = uuidParam(p.id);
  const index = /^\d{1,3}$/.test(p.index) ? Number(p.index) : NaN;
  if (!id || !Number.isInteger(index)) return jsonError(400, "Invalid request.", "BAD_REQUEST");
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_PART_BYTES) return jsonError(413, "That part of the file is too large.", "BAD_CHUNK");

  const data = await req.arrayBuffer();
  if (data.byteLength === 0 || data.byteLength > MAX_PART_BYTES) return jsonError(400, "Unexpected file part size.", "BAD_CHUNK");

  try {
    const res = await backendFetch(`/api/previews/${id}/chunks/${index}?userId=${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream" },
      body: data,
    });
    if (res.status === 204) return new NextResponse(null, { status: 204 });
    const body = await res.json().catch(() => ({ error: "Upload failed." }));
    return NextResponse.json(body, { status: res.status });
  } catch {
    return jsonError(502, "The upload service is unavailable. Please try again.", "BACKEND_UNAVAILABLE");
  }
}
