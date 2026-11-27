import * as React from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatTrend = {
  /** Direction of the change. */
  direction: "up" | "down" | "flat";
  /** Text shown next to the arrow, e.g. "+$1,200" or "3 days". */
  label: React.ReactNode;
  /** Whether this direction is good news. Defaults: up = positive, down = negative. */
  sentiment?: "positive" | "negative" | "neutral";
};

export function Stat({
  label,
  value,
  trend,
  hint,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  label: React.ReactNode;
  value: React.ReactNode;
  trend?: StatTrend;
  hint?: React.ReactNode;
}) {
  const sentiment = trend?.sentiment ?? (trend?.direction === "up" ? "positive" : trend?.direction === "down" ? "negative" : "neutral");
  const Arrow = trend?.direction === "up" ? ArrowUpRight : trend?.direction === "down" ? ArrowDownRight : ArrowRight;
  const directionText = trend?.direction === "up" ? "Up" : trend?.direction === "down" ? "Down" : "No change";
  return (
    <div data-slot="stat" className={cn("grid gap-1", className)} {...props}>
      <dt className="text-[13px] font-medium text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums tracking-tight">{value}</dd>
      {(trend || hint) && (
        <dd className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
          {trend && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-medium",
                sentiment === "positive" && "text-success",
                sentiment === "negative" && "text-destructive",
                sentiment === "neutral" && "text-muted-foreground"
              )}
            >
              <Arrow className="size-3.5" aria-hidden="true" />
              <span className="sr-only">{directionText}: </span>
              {trend.label}
            </span>
          )}
          {hint && <span className="text-muted-foreground">{hint}</span>}
        </dd>
      )}
    </div>
  );
}

/** Wrap Stats in this so dt/dd are valid (renders a <dl> grid). */
export function StatGroup({ className, ...props }: React.ComponentProps<"dl">) {
  return <dl className={cn("grid grid-cols-2 gap-6 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]", className)} {...props} />;
}
