"use client";

import { useState } from "react";
import { Check, Copy, Link2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCanNativeShare } from "../calculators/client-kit";
import { shareUrl, type ShareChannel } from "../warn/urls";
import { linkedInShareUrl, sharePrefill, SHARE_HEADING, whatsAppShareUrl, type ShareFacts } from "./share";

/**
 * Report edge 20. Shares the notice or company page with UTM tags only: no user ids, plan
 * data or contact collection, no invitations sent by NovaPivots, no "people used this" counts.
 */
export function ShareBlock({ url, facts, title }: { url: string; facts: ShareFacts; title: string }) {
  const canShare = useCanNativeShare();
  const [copied, setCopied] = useState<ShareChannel | null>(null);

  const text = (channel: ShareChannel) => sharePrefill(facts, shareUrl(url, channel));

  async function copy(channel: ShareChannel, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(channel);
      window.setTimeout(() => setCopied((c) => (c === channel ? null : c)), 2500);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section aria-labelledby="share-heading" className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-card print:hidden">
      <h2 id="share-heading" className="text-base font-semibold text-foreground">
        {SHARE_HEADING}
      </h2>
      <Textarea readOnly value={text("copy")} rows={3} aria-label="Message to share" className="text-sm" onFocus={(e) => e.currentTarget.select()} />
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <Button size="sm" onClick={() => navigator.share({ title, text: text("native") }).catch(() => undefined)}>
            <Share2 aria-hidden /> Share
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={() => copy("copy", shareUrl(url, "copy"))}>
          {copied === "copy" ? <Check aria-hidden /> : <Link2 aria-hidden />} {copied === "copy" ? "Link copied" : "Copy link"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => copy("slack", text("slack"))}>
          {copied === "slack" ? <Check aria-hidden /> : <Copy aria-hidden />} {copied === "slack" ? "Copied for Slack" : "Copy for Slack"}
        </Button>
        <Button asChild size="sm" variant="outline">
          <a href={linkedInShareUrl(shareUrl(url, "linkedin"))} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
        </Button>
        <Button asChild size="sm" variant="outline">
          <a href={whatsAppShareUrl(text("whatsapp"))} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        </Button>
      </div>
    </section>
  );
}
