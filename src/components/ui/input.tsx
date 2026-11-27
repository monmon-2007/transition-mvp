"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "./field";

export const controlBase =
  "w-full min-w-0 rounded-md border border-input bg-card text-[15px] text-foreground shadow-card transition-colors placeholder:text-muted-foreground/80 hover:border-muted-foreground/50 focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring/40 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive/30 sm:text-sm";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  const field = useFieldControl(props);
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        controlBase,
        "h-10 px-3 py-2 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        className
      )}
      {...props}
      {...field}
    />
  );
}
