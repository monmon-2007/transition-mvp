"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

type FieldContextValue = {
  controlId: string;
  labelId: string;
  hintId?: string;
  errorId?: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
};

const FieldContext = React.createContext<FieldContextValue | null>(null);

/**
 * Props a form control should spread so it is wired to its surrounding <Field>.
 * Explicit props on the control always win. Outside a Field it just echoes them.
 */
export function useFieldControl(
  props: {
    id?: string;
    "aria-describedby"?: string;
    "aria-invalid"?: React.AriaAttributes["aria-invalid"];
    required?: boolean;
    disabled?: boolean;
  } = {}
) {
  const ctx = React.useContext(FieldContext);
  if (!ctx) {
    return {
      id: props.id,
      "aria-describedby": props["aria-describedby"],
      "aria-invalid": props["aria-invalid"],
      required: props.required,
      disabled: props.disabled,
    };
  }
  const describedBy = [props["aria-describedby"], ctx.hintId, ctx.errorId].filter(Boolean).join(" ") || undefined;
  return {
    id: props.id ?? ctx.controlId,
    "aria-describedby": describedBy,
    "aria-invalid": props["aria-invalid"] ?? (ctx.invalid || undefined),
    required: props.required ?? (ctx.required || undefined),
    disabled: props.disabled ?? (ctx.disabled || undefined),
  };
}

/** For group controls (RadioGroup) that are named by the label rather than targeted by htmlFor. */
export function useFieldGroup() {
  const ctx = React.useContext(FieldContext);
  if (!ctx) return {};
  return {
    "aria-labelledby": ctx.labelId,
    "aria-describedby": [ctx.hintId, ctx.errorId].filter(Boolean).join(" ") || undefined,
    "aria-invalid": ctx.invalid || undefined,
    "aria-required": ctx.required || undefined,
  };
}

export interface FieldProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: React.ReactNode;
  /** Helper text shown under the control. */
  hint?: React.ReactNode;
  /** Error message; when set the control is marked aria-invalid and the message is announced. */
  error?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  /** Use "horizontal" for a Checkbox or Switch with the label beside it. */
  orientation?: "vertical" | "horizontal";
  /** Override the generated control id. */
  id?: string;
  /** The control is a group (RadioGroup): it is named via aria-labelledby, not htmlFor. */
  group?: boolean;
  children: React.ReactNode;
}

/**
 * Label + control + hint + error, wired with htmlFor / aria-describedby / aria-invalid.
 * Put exactly one design-system control (Input, Textarea, SelectTrigger's Select,
 * Checkbox, Switch, RadioGroup) inside.
 */
export function Field({
  label,
  hint,
  error,
  required = false,
  disabled = false,
  orientation = "vertical",
  id,
  group = false,
  className,
  children,
  ...props
}: FieldProps) {
  const auto = React.useId();
  const controlId = id ?? `field-${auto}`;
  const ctx: FieldContextValue = {
    controlId,
    labelId: `${controlId}-label`,
    hintId: hint ? `${controlId}-hint` : undefined,
    errorId: error ? `${controlId}-error` : undefined,
    invalid: Boolean(error),
    required,
    disabled,
  };

  const labelEl = (
    <Label id={ctx.labelId} htmlFor={group ? undefined : controlId} className={cn(disabled && "opacity-60")}>
      {label}
      {required && (
        <span aria-hidden="true" className="text-destructive">
          *
        </span>
      )}
    </Label>
  );

  const messages = (
    <>
      {hint && (
        <p id={ctx.hintId} className="text-[13px] leading-relaxed text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={ctx.errorId} className="text-[13px] font-medium leading-relaxed text-destructive">
          {error}
        </p>
      )}
    </>
  );

  return (
    <FieldContext.Provider value={ctx}>
      <div
        data-slot="field"
        data-invalid={ctx.invalid || undefined}
        className={cn(orientation === "vertical" ? "grid gap-2" : "flex items-start gap-3", className)}
        {...props}
      >
        {orientation === "vertical" ? (
          <>
            {labelEl}
            {children}
            {messages}
          </>
        ) : (
          <>
            <div className="pt-0.5">{children}</div>
            <div className="grid gap-1">
              {labelEl}
              {messages}
            </div>
          </>
        )}
      </div>
    </FieldContext.Provider>
  );
}
