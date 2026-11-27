import { cn } from "@/lib/utils";

/**
 * A date as a trail waypoint: month over day, set in mono.
 * `tone="signal"` marks dates that need attention now.
 */
export function WaypointDate({
  iso,
  tone = "default",
  size = "md",
  className,
}: {
  iso: string | null;
  tone?: "default" | "signal" | "muted";
  size?: "sm" | "md";
  className?: string;
}) {
  const date = iso ? new Date(`${iso}T00:00:00Z`) : null;
  const month = date?.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase();
  const day = date?.getUTCDate();

  return (
    <span
      className={cn(
        "inline-flex shrink-0 flex-col items-center justify-center rounded-md font-mono leading-none tabular-nums",
        size === "md" ? "h-12 w-12 gap-1" : "h-10 w-10 gap-0.5",
        tone === "signal" && "bg-signal-subtle text-signal-text",
        tone === "default" && "bg-secondary text-secondary-foreground",
        tone === "muted" && "border border-dashed border-input text-muted-foreground",
        className,
      )}
      aria-hidden="true"
    >
      {date ? (
        <>
          <span className={cn("tracking-wider", size === "md" ? "text-[10px]" : "text-[9px]")}>{month}</span>
          <span className={cn("font-medium", size === "md" ? "text-lg" : "text-base")}>{day}</span>
        </>
      ) : (
        <span className="text-[10px] tracking-wider">ANY</span>
      )}
    </span>
  );
}
