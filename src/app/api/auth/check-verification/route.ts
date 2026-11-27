import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backendClient";

// Used by the login page to distinguish "wrong password" from "unverified email"
export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("email");

  if (!email) {
    return NextResponse.json({ unverified: false }, { status: 200 });
  }

  try {
    const res = await backendFetch(
      `/auth/check-verification?email=${encodeURIComponent(email)}`
    );
    if (!res.ok) return NextResponse.json({ unverified: false });
    const data = await res.json();
    return NextResponse.json({ unverified: data.unverified === true });
  } catch {
    return NextResponse.json({ unverified: false });
  }
}
