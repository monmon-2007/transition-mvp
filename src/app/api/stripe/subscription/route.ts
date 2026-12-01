import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { backendFetch } from "@/lib/backendClient";
import { fetchPass } from "@/lib/pass";

export async function GET() {
  const session = (await getServerSession(authOptions as never)) as { user?: { id?: string; email?: string; name?: string } } | null;
  const userId = session?.user?.id;
  const userEmail = session?.user?.email;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Whitelist override — grant free Pro+ to specific emails
  const whitelist = (process.env.PRO_PLUS_WHITELIST || "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (userEmail && whitelist.includes(userEmail.toLowerCase())) {
    return NextResponse.json({ plan: "pro_plus", status: "active" });
  }

  // An active Transition Pass grants full access until it expires.
  const pass = await fetchPass(userId);
  if (pass.active) {
    return NextResponse.json({ plan: "pro_plus", status: "active", passExpiresAt: pass.expiresAt });
  }

  try {
    const res = await backendFetch(`/api/users/${userId}/subscription`);
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
    // No subscription record — return free tier
    return NextResponse.json({ plan: "free", status: "active" });
  } catch {
    return NextResponse.json({ plan: "free", status: "active" });
  }
}
