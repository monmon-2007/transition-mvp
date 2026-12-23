import type { Metadata } from "next";
import { GetReadyChecklist } from "./GetReadyChecklist";

export const metadata: Metadata = {
  title: "Getting ready for a possible layoff",
  description: "A free checklist for when you think a layoff may be coming: the records you can keep, the dates to know, and what not to take.",
  alternates: { canonical: "/get-ready" },
};

export default function GetReadyPage() {
  return (
    <main className="bg-background px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <p className="text-sm font-medium text-primary">Free checklist</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Getting ready (if you think a layoff may be coming)</h1>
          <p className="text-muted-foreground">
            This checklist is general information. It isn&apos;t legal advice, and your company&apos;s policies and agreements still apply.
          </p>
        </header>
        <GetReadyChecklist />
      </div>
    </main>
  );
}
