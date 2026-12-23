"use client";

/**
 * Small form fields for the rule cards. Values are stored as ISO dates, numbers or
 * null, so the plan inputs serialize cleanly to localStorage.
 */

import * as React from "react";
import { Field, useFieldControl } from "@/components/ui/field";
import { controlBase, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { parseMoney } from "@/lib/rules/format";
import { US_STATES } from "@/lib/usStates";

export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  const wired = useFieldControl(props);
  return <select {...props} {...wired} className={cn(controlBase, "h-10 pl-3 pr-8", className)} />;
}

type Base = { label: React.ReactNode; hint?: React.ReactNode; className?: string };

export function DateField({ label, hint, className, value, onChange }: Base & { value: string | null | undefined; onChange: (v: string | null) => void }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <Input type="date" value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} />
    </Field>
  );
}

/** Text that turns into a number on change; keeps what the user typed (commas, "$"). */
export function NumberField({
  label,
  hint,
  className,
  value,
  onChange,
  prefix,
  placeholder,
}: Base & { value: number | null | undefined; onChange: (v: number | null) => void; prefix?: string; placeholder?: string }) {
  const [text, setText] = React.useState(value != null ? String(value) : "");
  React.useEffect(() => {
    // Follow outside changes (clearing the plan) without fighting the user's typing.
    if (parseMoney(text) !== (value ?? null)) setText(value != null ? String(value) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <Field label={label} hint={hint} className={className}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{prefix}</span>}
        <Input
          inputMode="decimal"
          value={text}
          placeholder={placeholder}
          className={prefix ? "pl-7" : undefined}
          onChange={(e) => {
            setText(e.target.value);
            const n = parseMoney(e.target.value);
            onChange(n !== null && n >= 0 ? n : null);
          }}
        />
      </div>
    </Field>
  );
}

export function MoneyField(props: Base & { value: number | null | undefined; onChange: (v: number | null) => void; placeholder?: string }) {
  return <NumberField {...props} prefix="$" />;
}

export function ChoiceField<T extends string>({
  label,
  hint,
  className,
  value,
  onChange,
  options,
  placeholder = "Choose…",
}: Base & { value: T | null | undefined; onChange: (v: T | null) => void; options: { value: T; label: string }[]; placeholder?: string }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <NativeSelect value={value ?? ""} onChange={(e) => onChange((e.target.value || null) as T | null)}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

/** Yes / No / Not sure, stored as true / false / null. */
export function YesNoField({
  label,
  hint,
  className,
  value,
  onChange,
  unsureLabel = "Not sure",
}: Base & { value: boolean | null | undefined; onChange: (v: boolean | null) => void; unsureLabel?: string }) {
  const current = value === true ? "yes" : value === false ? "no" : "";
  return (
    <Field label={label} hint={hint} className={className}>
      <NativeSelect value={current} onChange={(e) => onChange(e.target.value === "yes" ? true : e.target.value === "no" ? false : null)}>
        <option value="">{unsureLabel}</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </NativeSelect>
    </Field>
  );
}

export function StateField({
  label = "State where you worked",
  hint,
  className,
  value,
  onChange,
  include = [],
}: Partial<Base> & { value: string | null | undefined; onChange: (v: string | null) => void; include?: string[] }) {
  const options = Object.entries(US_STATES)
    .filter(([code]) => code !== "PR" || include.includes("PR"))
    .sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <Field label={label} hint={hint} className={className}>
      <NativeSelect value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">Choose a state…</option>
        {options.map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
        {include.includes("VI") && <option value="VI">U.S. Virgin Islands</option>}
      </NativeSelect>
    </Field>
  );
}
