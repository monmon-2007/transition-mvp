import { ArrowRight } from "lucide-react";
import { toolPath } from "@/components/distribution/calculators/registry";
import { guidePath } from "@/components/distribution/guides";
import { TrackedLink } from "./TrackedLink";

const QUESTIONS = [
  { label: "What do I do after a layoff?", href: guidePath("what-to-do-after-a-layoff") },
  { label: "How long will my savings last?", href: toolPath("savings-runway-calculator") },
  { label: "COBRA or a Marketplace plan?", href: toolPath("cobra-vs-marketplace") },
  { label: "Is my severance offer fair?", href: guidePath("is-my-severance-offer-fair") },
  { label: "How long do I have to sign?", href: toolPath("severance-review-period-calculator") },
  { label: "Severance agreement in New York?", href: guidePath("new-york-severance-agreement") },
];

/** Homepage links to the free guides and calculators, by the question each one answers. */
export function QuestionLinks() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Start with a question</h2>
        <TrackedLink href="/tools" location="questions-all" className="text-sm font-medium text-primary underline-offset-2 hover:underline">
          All free guides and calculators
        </TrackedLink>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {QUESTIONS.map((q) => (
          <li key={q.href}>
            <TrackedLink
              href={q.href}
              location="questions"
              className="group flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              {q.label}
              <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
            </TrackedLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
