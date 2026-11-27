"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "./field";
import { controlBase } from "./input";

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  const field = useFieldControl(props);
  return (
    <textarea
      data-slot="textarea"
      className={cn(controlBase, "field-sizing-content min-h-24 px-3 py-2.5 leading-relaxed", className)}
      {...props}
      {...field}
    />
  );
}
