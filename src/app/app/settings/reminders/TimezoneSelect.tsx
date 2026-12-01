"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { controlBase } from "@/components/ui/input";
import { useFieldControl } from "@/components/ui/field";

/** US zones first; the full IANA list follows. A native select keeps ~400 options fast and accessible. */
const COMMON: { id: string; label: string }[] = [
  { id: "America/New_York", label: "Eastern (New York)" },
  { id: "America/Chicago", label: "Central (Chicago)" },
  { id: "America/Denver", label: "Mountain (Denver)" },
  { id: "America/Phoenix", label: "Arizona (Phoenix)" },
  { id: "America/Los_Angeles", label: "Pacific (Los Angeles)" },
  { id: "America/Anchorage", label: "Alaska (Anchorage)" },
  { id: "Pacific/Honolulu", label: "Hawaii (Honolulu)" },
  { id: "America/Puerto_Rico", label: "Atlantic (Puerto Rico)" },
];

function allZones(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return COMMON.map((z) => z.id);
  }
}

export function browserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
}

export function TimezoneSelect({
  value,
  onChange,
  className,
  ...props
}: Omit<React.ComponentProps<"select">, "onChange" | "value"> & { value: string; onChange: (tz: string) => void }) {
  const field = useFieldControl(props);
  const zones = React.useMemo(() => allZones(), []);
  const common = new Set(COMMON.map((z) => z.id));
  const others = zones.filter((z) => !common.has(z));
  // Keep a saved zone selectable even if this browser doesn't list it.
  if (value && !common.has(value) && !others.includes(value)) others.unshift(value);
  return (
    <select
      data-slot="native-select"
      className={cn(controlBase, "h-10 px-3 py-2", className)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...props}
      {...field}
    >
      <optgroup label="United States">
        {COMMON.map((z) => (
          <option key={z.id} value={z.id}>
            {z.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="All time zones">
        {others.map((z) => (
          <option key={z} value={z}>
            {z.replace(/_/g, " ")}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
