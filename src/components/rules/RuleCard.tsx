import * as React from "react";
import { ExternalLink } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { longDate } from "@/lib/rules/format";
import { secondaryLine, type Tier } from "@/lib/rules/provenance";

export type SourceLike = {
  label: string;
  url: string;
  citation?: string | null;
  tier: Tier;
  verifiedOn: string;
  vendor?: string | null;
};

/** "Source: {label} ({citation}). Last checked {date}." plus the secondary-tier line. */
export function SourceNote({ source, className, prefix = "Source" }: { source: SourceLike; className?: string; prefix?: string }) {
  const secondary = secondaryLine(source);
  return (
    <p className={cn("text-xs leading-relaxed text-muted-foreground", className)}>
      {prefix}:{" "}
      {source.url ? <ExternalTextLink href={source.url}>{source.label}</ExternalTextLink> : source.label}
      {source.citation && source.citation !== source.label ? ` (${source.citation})` : ""}. Last checked {longDate(source.verifiedOn)}.
      {secondary && <span className="mt-0.5 block">{secondary}</span>}
    </p>
  );
}

export function ExternalTextLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("font-medium text-primary underline-offset-2 hover:underline", className)}>
      {children}
      <ExternalLink className="ml-0.5 inline size-3 align-baseline" aria-hidden />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function RuleCard({
  title,
  description,
  children,
  className,
  id,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <Card id={id} className={cn("break-inside-avoid", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">{children}</CardContent>
    </Card>
  );
}

/** The computed result block inside a card. */
export function ResultBox({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("space-y-2 rounded-md bg-muted/50 px-4 py-3 text-foreground", className)}>{children}</div>;
}

export function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid items-start gap-4 sm:grid-cols-2">{children}</div>;
}
