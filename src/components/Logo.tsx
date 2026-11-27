import React from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  className?: string;
  /** Accessible name. Omit when a visible wordmark sits next to the mark. */
  title?: string;
}

/**
 * The NovaPivots mark: a dotted trail that starts at a point (the day you were laid
 * off), bends (the pivot) and ends at a trail-marker flag (where you're headed).
 * Colors come from theme tokens, so it works in light and dark mode.
 */
export default function Logo({ size = 32, className, title }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="40" height="40" rx="11" fill="var(--primary)" />
      {/* The trail */}
      <path
        d="M11 30 C11 22.5 14 20 20 20 C26 20 29 17.5 29 11"
        stroke="var(--primary-foreground)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="0.1 5.2"
      />
      {/* Where you start */}
      <circle cx="11" cy="30" r="2.6" fill="var(--primary-foreground)" />
      {/* Trail-marker flag */}
      <path d="M29 7 V15.5" stroke="var(--signal)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M29.6 7.4 L35 10 L29.6 12.6 Z" fill="var(--signal)" stroke="var(--signal)" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/** Mark plus the lowercase "novapivots" wordmark. */
export function LogoLockup({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Logo size={size} />
      <span className="font-display text-[1.2em] font-semibold leading-none tracking-[-0.03em] text-foreground">
        novapivots
      </span>
    </span>
  );
}
