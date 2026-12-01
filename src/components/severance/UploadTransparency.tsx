import { ShieldCheck } from "lucide-react";
import {
  TRANSPARENCY_DELETE, TRANSPARENCY_NOT_COVERED, TRANSPARENCY_SEND, TRANSPARENCY_UNPAID, fill,
} from "@/lib/severance/copy";

/**
 * The upload transparency box (report edge 7). The "doesn't keep it by default" sentence shows
 * only when the extraction model isn't a Covered Model (the backend refuses Covered Models, so
 * in practice it always shows).
 */
export default function UploadTransparency({
  modelIsCovered,
  paidDaysAfterPass,
  unpaidRawDays,
  unpaidExtractionDays,
}: {
  modelIsCovered: boolean;
  paidDaysAfterPass: number;
  unpaidRawDays: number;
  unpaidExtractionDays: number;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
      <p className="mb-1.5 flex items-center gap-2 font-medium">
        <ShieldCheck className="size-4 text-primary" aria-hidden /> Where your agreement goes
      </p>
      <p>
        {TRANSPARENCY_SEND}
        {!modelIsCovered && ` ${TRANSPARENCY_NOT_COVERED}`} {fill(TRANSPARENCY_DELETE, { n: paidDaysAfterPass })}
      </p>
      <p className="mt-1.5 text-muted-foreground">
        {fill(TRANSPARENCY_UNPAID, { raw_days: unpaidRawDays, extraction_days: unpaidExtractionDays })} Files are stored encrypted.
      </p>
    </div>
  );
}
