"use client";

import { useEffect, useState } from "react";

type Item = { id: string; text: string; name: string; disclosure: string | null; month: string };

/**
 * Every consented testimonial, newest first, critical ones included, each with its disclosure
 * (report edge 16). No star average, no outcome numbers, nothing AI-written. Renders nothing
 * until at least one testimonial is published.
 */
export default function Testimonials({ className }: { className?: string }) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/testimonials")
      .then((r) => (r.ok ? r.json() : { testimonials: [] }))
      .then((d) => {
        if (!cancelled) setItems(Array.isArray(d.testimonials) ? d.testimonials : []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;
  return (
    <section aria-labelledby="testimonials-heading" className={className}>
      <h2 id="testimonials-heading" className="mb-2 text-center text-2xl font-semibold text-foreground">
        What people told us
      </h2>
      <p className="mb-8 text-center text-sm text-muted-foreground">
        Everything people agreed to share, in the order we received it, including the critical ones.
      </p>
      <ul className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
        {items.map((t) => (
          <li key={t.id} className="rounded-xl border border-border bg-card p-5">
            <blockquote className="text-[15px] leading-relaxed text-foreground">&ldquo;{t.text}&rdquo;</blockquote>
            <p className="mt-3 text-sm font-medium text-foreground">{t.name}</p>
            {t.disclosure && <p className="mt-0.5 text-xs text-muted-foreground">{t.disclosure}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
