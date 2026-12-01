"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EMBED_CREDIT } from "../site";

/** The iframe code for partner sites. The credit is plain text inside the frame, never a keyword link. */
export function EmbedSnippet({ src, title, height }: { src: string; title: string; height: number }) {
  const code = `<iframe src="${src}" title="${title}" width="100%" height="${height}" style="border:0;max-width:720px" loading="lazy"></iframe>`;
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-3">
      <Textarea readOnly value={code} rows={3} aria-label="Embed code" className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copied" : "Copy embed code"}
        </Button>
        <p className="text-xs text-muted-foreground">The frame shows &ldquo;{EMBED_CREDIT}&rdquo; under the calculator. It runs in the visitor&apos;s browser and stores nothing.</p>
      </div>
    </div>
  );
}
