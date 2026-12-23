"use client";

import { openCookieChoices } from "@/lib/cookieConsent";
import { cn } from "@/lib/utils";

/** Looks like the links around it; shows the cookie banner again. */
export function CookieChoicesButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookieChoices} className={cn("cursor-pointer text-left hover:text-foreground", className)}>
      Cookie choices
    </button>
  );
}
