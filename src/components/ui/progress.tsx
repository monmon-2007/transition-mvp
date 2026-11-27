"use client";

import * as React from "react";
import { Progress as ProgressPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/** Give it an accessible name: aria-label or aria-labelledby. */
export function Progress({
  className,
  value,
  max = 100,
  tone = "primary",
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & { tone?: "primary" | "success" | "warning" | "destructive" }) {
  const pct = value == null ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  const bar = { primary: "bg-primary", success: "bg-success", warning: "bg-warning", destructive: "bg-destructive" }[tone];
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      max={max}
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn("h-full rounded-full transition-[width] duration-300", bar)}
        style={{ width: `${pct}%` }}
      />
    </ProgressPrimitive.Root>
  );
}
