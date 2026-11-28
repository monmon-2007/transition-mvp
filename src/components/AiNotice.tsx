import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Discloses that content was produced by AI and should be checked. Shown next to every
 * AI output (document extraction, resume and cover-letter drafts, negotiation emails).
 */
export default function AiNotice({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <p className={cn("flex items-start gap-2 text-xs leading-relaxed text-muted-foreground", className)}>
      <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        {children ??
          "Written by AI from your documents. It can miss or misread things, so check it against the original. This is general information, not legal advice."}
      </span>
    </p>
  );
}
