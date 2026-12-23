import type { Metadata } from "next";
import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";

/** The page is a client component, so its metadata lives here. */
export const metadata: Metadata = {
  title: "Pricing: free deadline plan, one-time severance pass",
  description: `Your deadline plan is free. The Transition Pass explains every clause in your own severance agreement: $${PASS_PRICE_USD} once for ${PASS_DAYS} days, no subscription, full refund within 14 days.`,
  alternates: { canonical: "/pricing" },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
