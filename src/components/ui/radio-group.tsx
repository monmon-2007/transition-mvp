"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { useFieldGroup } from "./field";
import { Label } from "./label";

export function RadioGroup({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  const group = useFieldGroup();
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn("grid gap-3", className)} {...group} {...props} />;
}

export function RadioGroupItem({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "peer aspect-square size-[18px] shrink-0 rounded-full border border-input bg-card shadow-card transition-colors hover:border-muted-foreground/60 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive data-[state=checked]:border-primary",
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <span className="size-2 rounded-full bg-primary" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}

/** Convenience: a radio item with its own associated label and optional description. */
export function RadioGroupOption({
  value,
  label,
  description,
  disabled,
  className,
}: {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const id = React.useId();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <RadioGroupItem value={value} id={id} disabled={disabled} aria-describedby={description ? `${id}-d` : undefined} className="mt-0.5" />
      <div className="grid gap-1">
        <Label htmlFor={id} className="font-normal">
          {label}
        </Label>
        {description && (
          <p id={`${id}-d`} className="text-[13px] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
