'use client';

import Link from 'next/link';
import { Lock, Sparkles } from 'lucide-react';
import { PASS_DAYS, PASS_PRICE_USD } from '@/lib/pricing';
import { Button } from '@/components/ui/button';

type Props = {
  feature: string;
  /**
   * Kept for existing callers. Every paid feature is now in the one Severance Pass,
   * so the plan no longer changes what is shown.
   */
  requiredPlan?: 'pro' | 'pro_plus';
};

/** Full-width prompt for a section that needs the Severance Pass. */
export default function UpgradePrompt({ feature }: Props) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 text-center">
      <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-full bg-accent">
        <Lock className="size-5 text-primary" aria-hidden />
      </div>
      <h3 className="mb-2 text-lg font-semibold text-foreground">{feature} is part of the Severance Pass</h3>
      <p className="mx-auto mb-5 max-w-md text-sm text-muted-foreground">
        Every clause in your agreement explained, with questions and a brief for a lawyer. One payment of ${PASS_PRICE_USD} for{' '}
        {PASS_DAYS} days. It never renews.
      </p>
      <Button asChild>
        <Link href="/pricing">
          <Sparkles aria-hidden /> See the Severance Pass
        </Link>
      </Button>
    </div>
  );
}

/** Small inline badge next to buttons or section headers. */
export function ProBadge(_props: { plan?: 'pro' | 'pro_plus' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-medium leading-none text-accent-foreground">
      <Sparkles className="size-2.5" aria-hidden />
      Pass
    </span>
  );
}

/** Compact prompt shown when a user clicks a gated button. */
export function InlineUpgradePrompt({ feature }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-muted px-4 py-3">
      <Lock className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="flex-1 text-sm text-foreground">
        <strong className="font-medium">{feature}</strong> is part of the Severance Pass.
      </p>
      <Button asChild size="sm">
        <Link href="/pricing">See the pass</Link>
      </Button>
    </div>
  );
}
