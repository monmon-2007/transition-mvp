"use client";

import Link from "next/link";
import posthog from "posthog-js";
import type { ComponentProps } from "react";

/** A Link that records which call-to-action was clicked. */
export function TrackedLink({ location, ...props }: ComponentProps<typeof Link> & { location: string }) {
  return <Link {...props} onClick={() => posthog.capture("cta_clicked", { location })} />;
}
