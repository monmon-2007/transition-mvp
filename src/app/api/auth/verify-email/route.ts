import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Missing verification token" }, { status: 400 });
  }

  try {
    const res = await backendFetch(`/auth/verify?token=${encodeURIComponent(token)}`);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json({ error: data.error || "Verification failed" }, { status: res.status });
    }

    return NextResponse.json({ message: "Email verified successfully" }, { status: 200 });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json({ error: "Verification service unavailable" }, { status: 502 });
  }
}
