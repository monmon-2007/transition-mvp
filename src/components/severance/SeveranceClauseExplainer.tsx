"use client";

import { useState } from "react";
import { Copy, Check, HelpCircle, Lock } from "lucide-react";
import type { LayoffIntakeApiResponse } from "@/lib/api/layoffIntake";
import { explainClauses, GENERAL_LAWYER_QUESTIONS, splitByAccess } from "@/lib/severance/clauses";
import BuyPassButton from "@/components/pricing/BuyPassButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/**
 * Explains the terms found in the user's severance documents and collects questions
 * to take to HR or an employment lawyer. No verdicts and no scores. Without a pass it matches
 * the free agreement preview: every term and date found is listed, and the severance payment
 * and the release are explained in full.
 */
export default function SeveranceClauseExplainer({
  intake,
  hasPass,
}: {
  intake: Partial<LayoffIntakeApiResponse> | null;
  hasPass: boolean;
}) {
  const { explained, locked } = splitByAccess(explainClauses(intake), hasPass);
  const allQuestions = [...explained.flatMap((c) => c.questions), ...GENERAL_LAWYER_QUESTIONS];
  const [copied, setCopied] = useState(false);

  const copyQuestions = async () => {
    try {
      await navigator.clipboard.writeText(allQuestions.map((q) => `• ${q}`).join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section aria-labelledby="clause-explainer-heading" className="space-y-4">
      <div>
        <h2 id="clause-explainer-heading" className="text-lg font-semibold text-foreground">
          What your agreement says
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Plain-language explanations of the terms we found, and questions worth asking before you decide.
        </p>
      </div>

      <Alert variant="info">
        <AlertDescription>
          This is general information, not legal advice. Whether to sign, and how any clause applies to you,
          depends on your situation and your state. An employment lawyer can review the agreement with you;
          many offer flat-fee severance reviews. Your state or local bar&apos;s referral service can help you find one:{" "}
          <a
            href="https://www.americanbar.org/groups/legal_services/flh-home/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
          >
            find legal help (American Bar Association)
          </a>
          .
        </AlertDescription>
      </Alert>

      {explained.length + locked.length === 0 && (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            We haven&apos;t found any severance terms yet. Upload your agreement or add its details to see them explained here.
          </CardContent>
        </Card>
      )}

      {explained.length > 0 && (
        <ul className="space-y-3">
          {explained.map((clause) => (
            <li key={clause.id}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{clause.title}</CardTitle>
                  <CardDescription>{clause.found}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="text-foreground">{clause.meaning}</p>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      <HelpCircle className="size-3.5" aria-hidden /> Questions to ask
                    </p>
                    <ul className="list-disc space-y-1 pl-5 text-foreground">
                      {clause.questions.map((q) => <li key={q}>{q}</li>)}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {locked.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {locked.length === 1 ? "1 more term we found" : `${locked.length} more terms we found`}
            </CardTitle>
            <CardDescription>
              The Transition Pass explains {locked.length === 1 ? "it" : "each one"} in plain language, with questions to ask.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 text-sm">
            <ul className="divide-y divide-border rounded-lg border border-border">
              {locked.map((clause) => (
                <li key={clause.id} className="flex items-start gap-2.5 px-3 py-2.5">
                  <Lock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  <span>
                    <span className="font-medium text-foreground">{clause.title}</span>
                    <span className="block text-muted-foreground">{clause.found}</span>
                  </span>
                </li>
              ))}
            </ul>
            <BuyPassButton source="severance-terms" className="sm:max-w-sm" />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Questions for an employment lawyer</CardTitle>
          <CardDescription>Bring these to a consultation, or send them to HR in writing.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ul className="list-disc space-y-1 pl-5 text-foreground">
            {GENERAL_LAWYER_QUESTIONS.map((q) => <li key={q}>{q}</li>)}
          </ul>
          <Button variant="outline" size="sm" onClick={copyQuestions}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? "Copied" : `Copy all ${allQuestions.length} questions`}
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
