import * as React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
  ...props
}: Omit<React.ComponentProps<"header">, "title"> & {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header
      data-slot="page-header"
      className={cn("@container pb-6", className)}
      {...props}
    >
      {/* Container query: stacks whenever the header itself is narrow, not just the viewport. */}
      <div className="flex flex-col gap-4 @xl:flex-row @xl:items-end @xl:justify-between">
      <div className="grid gap-1.5">
        {eyebrow && <p className="text-[13px] font-medium text-primary">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-balance @xl:text-[28px] @xl:leading-9">{title}</h1>
        {description && <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}
