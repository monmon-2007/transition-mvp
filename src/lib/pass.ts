import { backendFetch } from "@/lib/backendClient";

export type PassInfo = { active: boolean; expiresAt: string | null };

const NO_PASS: PassInfo = { active: false, expiresAt: null };

/** Server-only: the user's Transition Pass status from the backend. Fails closed. */
export async function fetchPass(userId: string): Promise<PassInfo> {
  try {
    const res = await backendFetch(`/api/users/${userId}/pass`);
    if (!res.ok) return NO_PASS;
    const data = await res.json();
    return { active: data.active === true, expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : null };
  } catch {
    return NO_PASS;
  }
}
