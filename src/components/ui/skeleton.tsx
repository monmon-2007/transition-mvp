import * as React from "react";
import { cn } from "@/lib/utils";

/** Loading placeholder. Static (no shimmer) to keep motion low; wrap groups in aria-busy containers. */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn("rounded-md bg-muted", className)} {...props} />;
}
