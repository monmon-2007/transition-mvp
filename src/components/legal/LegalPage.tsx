import Link from "next/link";
import type { ReactNode } from "react";
import { CookieChoicesButton } from "@/components/CookieChoicesButton";

export const CONTACT_EMAIL = "contact@contact.novapivots.com";

/** Shared layout for the policy pages (privacy, health data, terms, refunds). */
export function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-20 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="mt-2 font-mono text-xs text-muted-foreground">Last updated {updated}</p>
      {intro && <div className="mt-6 text-[15px] leading-relaxed text-foreground">{intro}</div>}
      <div className="mt-8 space-y-8">{children}</div>
      <nav aria-label="Policies" className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-sm text-muted-foreground">
        <Link href="/privacy" className="hover:text-foreground">Privacy policy</Link>
        <Link href="/privacy/health-data" className="hover:text-foreground">Consumer health data policy</Link>
        <Link href="/terms" className="hover:text-foreground">Terms of use</Link>
        <Link href="/refunds" className="hover:text-foreground">Refund policy</Link>
        <Link href="/contact" className="hover:text-foreground">Contact</Link>
        <CookieChoicesButton />
      </nav>
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-muted-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  );
}

export function ContactLine() {
  return (
    <p>
      Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or use the <Link href="/contact">contact form</Link>.
    </p>
  );
}
