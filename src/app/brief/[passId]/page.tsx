"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Plus, Printer, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import BarReferralBox from "@/components/severance/BarReferralBox";
import { ExplainerHeading } from "@/components/severance/ClauseCard";
import { computeDeadlines, type DeadlineItem } from "@/lib/deadlines";
import { deadlineInputFromIntake } from "@/lib/deadlines/fromIntake";
import { deadlineInputFromPlan, loadPlanInputs, planInputsKey, type PlanInputs } from "@/lib/planInputs";
import { parseDate } from "@/lib/deadlines/dates";
import { MoneyLedger } from "@/components/rules/MoneyLedger";
import { fetchLayoffIntake } from "@/lib/api/layoffIntake";
import { explainerFor, GENERAL_QUESTIONS } from "@/lib/severance/clauseLibrary";
import { BRIEF_FOOTER, BRIEF_NOTICE } from "@/lib/severance/copy";
import { stateFromText } from "@/lib/severance/barReferral";
import { briefEmployer } from "@/lib/severance/briefCover";
import { DOCUMENTS, EMPTY_NOTES, loadNotes, notesKey, saveNotes, sortedTimeline, type BriefNotes } from "@/lib/severance/briefNotes";
import { isUnlocked, type BriefData, type UnlockedClause } from "@/lib/severance/types";

const fmt = (iso: string | null | undefined) => {
  if (!iso) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};

type DateRow = { date: string | null; what: string; source: string; status: string };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="brief-section mt-8 break-inside-avoid-page">
      <h2 className="mb-3 border-b border-border pb-1.5 text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

/** /brief/{passId}: the lawyer-ready brief (report edge 11). Printed or saved as PDF with the browser. */
export default function BriefPage() {
  const { passId } = useParams<{ passId: string }>();
  const { data: session } = useSession();
  const userId = (session?.user as { id?: string } | undefined)?.id ?? null;
  const [brief, setBrief] = useState<BriefData | null>(null);
  const [engineDates, setEngineDates] = useState<DeadlineItem[]>([]);
  // The money ledger (report edge 27), from the answers kept in this browser.
  const [ledgerInput, setLedgerInput] = useState<{ plan: PlanInputs; separation: Date | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = userId ? notesKey(userId, passId) : null;
  const [stored, setStored] = useState<{ key: string | null; notes: BriefNotes }>({ key: null, notes: EMPTY_NOTES });
  const notes = stored.key === key ? stored.notes : key ? loadNotes(key) : EMPTY_NOTES;
  const [newQuestion, setNewQuestion] = useState("");
  const [event, setEvent] = useState({ date: "", text: "" });

  useEffect(() => {
    fetch(`/api/passes/${passId}/brief`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.code === "PASS_REQUIRED" ? "The brief is part of an active Transition Pass." : d.error ?? "We couldn't load your brief.");
        setBrief(d as BriefData);
      })
      .catch((e) => setError(e.message));
  }, [passId]);

  useEffect(() => {
    if (!userId) return;
    fetchLayoffIntake()
      .then((intake) => {
        const plan = loadPlanInputs(planInputsKey(userId));
        setEngineDates(computeDeadlines(deadlineInputFromPlan(plan, deadlineInputFromIntake(intake))).filter((d) => d.dueDate));
        setLedgerInput({ plan, separation: parseDate(intake?.terminationDate) ?? parseDate(intake?.lastWorkingDay) ?? parseDate(plan.terminationDate) });
      })
      .catch(() => {});
  }, [userId, passId]);

  function update(next: BriefNotes) {
    setStored({ key, notes: next });
    if (key) saveNotes(key, next);
  }

  const clauses: UnlockedClause[] = useMemo(
    () => (brief?.agreements ?? []).flatMap((a) => a.clauses.filter(isUnlocked)),
    [brief],
  );

  const dates: DateRow[] = useMemo(() => {
    const rows: DateRow[] = [];
    for (const a of brief?.agreements ?? []) {
      for (const d of a.deadlines) {
        rows.push({
          date: d.date,
          what: `${d.label}: ${d.dateOrRule}`,
          source: d.sourcePage ? `Agreement, page ${d.sourcePage}` : "Agreement",
          status: d.date ? "Stated in the agreement" : "A rule in the agreement",
        });
      }
    }
    for (const d of engineDates) {
      rows.push({
        date: d.dueDate,
        what: d.title,
        source: d.source.citation ?? d.source.label,
        status: d.basis === "document" ? "From your documents" : "Estimated; confirm against your documents",
      });
    }
    return rows.sort((x, y) => (x.date ?? "9999").localeCompare(y.date ?? "9999"));
  }, [brief, engineDates]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Alert variant="info"><AlertDescription>{error} <Link href="/pricing" className="underline">See the pass</Link></AlertDescription></Alert>
      </main>
    );
  }
  if (!brief) return <main className="mx-auto max-w-3xl px-4 py-10"><Skeleton className="h-96 w-full" /></main>;

  const first = brief.agreements[0];
  const consideration = first?.header?.consideration;
  const byType = (t: string) => clauses.find((c) => c.clauseType === t);
  const deadlineMatching = (re: RegExp) => brief.agreements.flatMap((a) => a.deadlines).find((d) => re.test(d.label));
  const signBy = deadlineMatching(/sign|consider|review/i);
  const revocation = deadlineMatching(/revoc/i);
  const state = stateFromText(first?.header?.governingLaw ?? brief.cover.location);
  const owbpa = engineDates.find((d) => d.checklist);
  const cover = { ...brief.cover, name: notes.cover.name || brief.cover.name, role: notes.cover.role || brief.cover.role };

  return (
    <main className="brief mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <style>{`
        @page { size: Letter; margin: 0.75in; }
        @media print {
          body > header, nav, .print\\:hidden { display: none !important; }
          .brief { max-width: none; padding: 0 0 0.6in 0; }
          .brief-footer { position: fixed; bottom: 0; left: 0; right: 0; font-size: 9px; }
          .brief input, .brief button { display: none !important; }
        }
      `}</style>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/agreement" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Your agreements
        </Link>
        <Button onClick={() => window.print()}><Printer aria-hidden /> Print / Save as PDF</Button>
      </div>

      <header className="break-inside-avoid-page">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Brief for a consultation with a lawyer</p>
        <h1 className="mt-1 text-2xl font-semibold text-foreground">{cover.name || "My severance agreement"}</h1>
        <p className="mt-2 rounded-md border border-border px-3 py-2 text-sm text-foreground">{BRIEF_NOTICE}</p>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {[
            ["Employer", briefEmployer(brief)],
            ["Role", cover.role],
            ["Hire date (entered by you)", fmt(notes.cover.hireDate)],
            ["Notice date (entered by you)", fmt(notes.cover.noticeDate)],
            ["Last day", fmt(cover.lastWorkingDay ?? cover.terminationDate)],
            ["Prepared", fmt(brief.preparedOn)],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-2"><dt className="text-muted-foreground">{k}:</dt><dd className="text-foreground">{v || "—"}</dd></div>
          ))}
        </dl>
        <div className="mt-3 grid gap-2 sm:grid-cols-4 print:hidden">
          <Input aria-label="Your name" placeholder="Your name" value={notes.cover.name ?? ""} onChange={(e) => update({ ...notes, cover: { ...notes.cover, name: e.target.value } })} />
          <Input aria-label="Your role" placeholder="Role" value={notes.cover.role ?? ""} onChange={(e) => update({ ...notes, cover: { ...notes.cover, role: e.target.value } })} />
          <Input aria-label="Hire date" type="date" value={notes.cover.hireDate ?? ""} onChange={(e) => update({ ...notes, cover: { ...notes.cover, hireDate: e.target.value } })} />
          <Input aria-label="Notice date" type="date" value={notes.cover.noticeDate ?? ""} onChange={(e) => update({ ...notes, cover: { ...notes.cover, noticeDate: e.target.value } })} />
        </div>
      </header>

      <Section title="Key dates">
        {dates.length === 0 ? <p className="text-sm text-muted-foreground">No dates yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr><th className="py-1.5 pr-3 font-medium">Date</th><th className="py-1.5 pr-3 font-medium">What it is</th><th className="py-1.5 pr-3 font-medium">Source</th><th className="py-1.5 font-medium">Status</th></tr>
            </thead>
            <tbody>
              {dates.map((d, i) => (
                <tr key={i} className="border-t border-border align-top">
                  <td className="py-1.5 pr-3 whitespace-nowrap">{fmt(d.date) ?? "—"}</td>
                  <td className="py-1.5 pr-3">{d.what}</td>
                  <td className="py-1.5 pr-3">{d.source}</td>
                  <td className="py-1.5">{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {owbpa?.checklist && (
          <div className="mt-4 text-sm">
            <p className="text-foreground">{owbpa.checklist.intro}</p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5">{owbpa.checklist.items.map((i) => <li key={i}>{i}</li>)}</ul>
            <p className="mt-1.5 text-foreground">{owbpa.checklist.outro}</p>
          </div>
        )}
      </Section>

      {ledgerInput && (
        <div className="brief-section mt-8 break-inside-avoid-page">
          <MoneyLedger plan={ledgerInput.plan} separation={ledgerInput.separation} onBrief />
        </div>
      )}

      <Section title="Agreement summary">
        <dl className="grid gap-y-2 text-sm">
          {[
            ["What it says you receive", consideration?.amount ? `${consideration.amount}${consideration.schedule ? `, ${consideration.schedule}` : ""}` : null],
            ["Benefits continuation", byType("benefits_cobra")?.paraphrase ?? byType("benefits_cobra")?.quote],
            ["Equity", byType("equity")?.paraphrase ?? byType("equity")?.quote],
            ["Governing law", first?.header?.governingLaw],
            ["Sign by", signBy ? `${signBy.date ? fmt(signBy.date) + " — " : ""}${signBy.dateOrRule}` : null],
            ["Revocation window", revocation?.dateOrRule],
          ].map(([k, v]) => (
            <div key={k} className="grid gap-1 sm:grid-cols-[12rem_1fr]"><dt className="text-muted-foreground">{k}</dt><dd className="text-foreground">{v || "Not found in the agreement"}</dd></div>
          ))}
        </dl>
      </Section>

      <Section title="Clause inventory">
        <ul className="space-y-4">
          {clauses.map((c) => {
            const ex = explainerFor(c.clauseType);
            return (
              <li key={c.id} className="break-inside-avoid-page text-sm">
                <p className="font-medium text-foreground">{c.title}{c.page ? ` (page ${c.page})` : ""}</p>
                {c.quote && <p className="mt-1 text-foreground">&ldquo;{c.quote}&rdquo;</p>}
                <p className="mt-1 text-xs text-muted-foreground"><ExplainerHeading /> {ex.covers}</p>
                <ul className="mt-1.5 space-y-1">
                  {ex.questions.map((q) => (
                    <li key={q} className="flex items-start gap-2">
                      <Checkbox
                        className="mt-0.5 print:hidden"
                        aria-label={`Add to my questions: ${q}`}
                        checked={notes.chosenQuestions.includes(q)}
                        onCheckedChange={(v) => update({ ...notes, chosenQuestions: v ? [...notes.chosenQuestions, q] : notes.chosenQuestions.filter((x) => x !== q) })}
                      />
                      <span className="text-foreground">{q}</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="My questions">
        <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
          {[...notes.chosenQuestions, ...notes.ownQuestions].map((q) => (
            <li key={q}>
              {q}{" "}
              {notes.ownQuestions.includes(q) && (
                <button type="button" aria-label="Remove question" className="align-middle text-muted-foreground print:hidden" onClick={() => update({ ...notes, ownQuestions: notes.ownQuestions.filter((x) => x !== q) })}><X className="inline size-3" /></button>
              )}
            </li>
          ))}
          {notes.chosenQuestions.length + notes.ownQuestions.length === 0 && GENERAL_QUESTIONS.map((q) => <li key={q}>{q}</li>)}
        </ul>
        <form className="mt-3 flex gap-2 print:hidden" onSubmit={(e) => { e.preventDefault(); const q = newQuestion.trim(); if (q && !notes.ownQuestions.includes(q)) update({ ...notes, ownQuestions: [...notes.ownQuestions, q] }); setNewQuestion(""); }}>
          <Input value={newQuestion} onChange={(e) => setNewQuestion(e.target.value.slice(0, 300))} placeholder="Add your own question" aria-label="Add your own question" />
          <Button type="submit" variant="outline"><Plus aria-hidden /> Add</Button>
        </form>
      </Section>

      <Section title="My timeline (entered by me)">
        <ul className="space-y-1 text-sm text-foreground">
          {sortedTimeline(notes.timeline).map((e) => (
            <li key={e.id}>
              <span className="text-muted-foreground">{fmt(e.date) ?? "No date"}:</span> {e.text}{" "}
              <button type="button" aria-label="Remove event" className="align-middle text-muted-foreground print:hidden" onClick={() => update({ ...notes, timeline: notes.timeline.filter((x) => x.id !== e.id) })}><X className="inline size-3" /></button>
            </li>
          ))}
          {notes.timeline.length === 0 && <li className="text-muted-foreground">Add events such as when you were told, meetings with HR and when you received the agreement.</li>}
        </ul>
        <form className="mt-3 grid gap-2 sm:grid-cols-[10rem_1fr_auto] print:hidden" onSubmit={(e) => { e.preventDefault(); if (!event.text.trim()) return; update({ ...notes, timeline: [...notes.timeline, { id: crypto.randomUUID(), date: event.date, text: event.text.trim().slice(0, 300) }] }); setEvent({ date: "", text: "" }); }}>
          <Input type="date" aria-label="Event date" value={event.date} onChange={(e) => setEvent({ ...event, date: e.target.value })} />
          <Input aria-label="What happened" placeholder="What happened" value={event.text} onChange={(e) => setEvent({ ...event, text: e.target.value })} />
          <Button type="submit" variant="outline"><Plus aria-hidden /> Add</Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground print:hidden">Your questions, timeline and checklist stay in this browser; we don&apos;t receive them.</p>
      </Section>

      <Section title="Documents to bring">
        <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
          {DOCUMENTS.map((d) => (
            <li key={d.key} className="flex items-center gap-2">
              <Checkbox id={`doc-${d.key}`} checked={!!notes.documents[d.key]} onCheckedChange={(v) => update({ ...notes, documents: { ...notes.documents, [d.key]: v === true } })} />
              <label htmlFor={`doc-${d.key}`} className="text-foreground">{d.label}: {notes.documents[d.key] ? "have it" : "don't have it yet"}</label>
            </li>
          ))}
        </ul>
      </Section>

      <BarReferralBox initialState={state} className="brief-section mt-8 rounded-xl border border-border p-5 break-inside-avoid-page" />

      <footer className="brief-footer mt-10 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">{BRIEF_FOOTER}</footer>
    </main>
  );
}
