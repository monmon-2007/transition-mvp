"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, HeartPulse, Loader2, Lock, Plus, Trash2 } from "lucide-react";
import type { CoverageComparison as Comparison, PlanSummary, UnsupportedState } from "@/lib/marketplace/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { PASS_DAYS, PASS_PRICE_USD } from "@/lib/pricing";

type Person = { age: string; usesTobacco: boolean };
type NeedsCounty = { needsCounty: true; counties: { fips: string; name: string }[] };
type Result = Comparison | UnsupportedState | NeedsCounty;

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const toNumber = (s: string) => {
  const n = Number(s.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

/**
 * COBRA vs HealthCare.gov Marketplace, with real plan prices for the user's ZIP code.
 * Compares options; never recommends a plan.
 */
export default function CoverageComparison({ defaultZip }: { defaultZip?: string }) {
  const [zip, setZip] = useState(defaultZip ?? "");
  const [people, setPeople] = useState<Person[]>([{ age: "", usesTobacco: false }]);
  const [income, setIncome] = useState("");
  const [cobra, setCobra] = useState("");
  const [countyFips, setCountyFips] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const updatePerson = (i: number, patch: Partial<Person>) =>
    setPeople((list) => list.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  async function compare(fips = countyFips) {
    setError(null);
    const ages = people.map((p) => toNumber(p.age));
    if (!/^\d{5}$/.test(zip)) return setError("Enter your 5-digit ZIP code.");
    if (ages.some((a) => !Number.isInteger(a) || a < 0 || a > 120)) return setError("Enter an age for everyone you want covered.");
    const incomeNum = toNumber(income);
    if (!Number.isFinite(incomeNum) || incomeNum < 0) return setError("Enter your expected household income, or 0.");
    const cobraNum = cobra.trim() ? toNumber(cobra) : null;
    if (cobraNum !== null && (!Number.isFinite(cobraNum) || cobraNum < 0)) return setError("Enter your COBRA monthly price as a number.");

    setLoading(true);
    try {
      const res = await fetch("/api/health-coverage/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zip,
          countyFips: fips,
          income: incomeNum,
          people: people.map((p, i) => ({ age: ages[i], usesTobacco: p.usesTobacco })),
          cobraMonthly: cobraNum,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <HeartPulse className="size-5 text-primary" aria-hidden /> COBRA or a Marketplace plan?
        </CardTitle>
        <CardDescription>
          Real plan prices for your ZIP code from HealthCare.gov, after the tax credit you&apos;d likely get, side by side with COBRA.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setCountyFips(undefined);
            compare(undefined);
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="cov-zip">ZIP code</Label>
            <Input id="cov-zip" inputMode="numeric" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))} placeholder="78701" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="cov-cobra">COBRA price per month</Label>
            <Input id="cov-cobra" inputMode="decimal" value={cobra} onChange={(e) => setCobra(e.target.value)} placeholder="From your COBRA notice, e.g. 780" />
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="cov-income">Expected household income for the year</Label>
            <Input id="cov-income" inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. 62000" />
            <p className="text-xs text-muted-foreground">
              Include pay already received this year, severance and unemployment. Lower income after a layoff often means a bigger tax credit.
            </p>
          </div>

          <fieldset className="grid gap-2 sm:col-span-2">
            <legend className="mb-1 text-sm font-medium text-foreground">Who needs coverage</legend>
            {people.map((p, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3">
                <Label htmlFor={`cov-age-${i}`} className="w-20 shrink-0 font-normal text-muted-foreground">
                  {i === 0 ? "You" : `Person ${i + 1}`}
                </Label>
                <Input id={`cov-age-${i}`} inputMode="numeric" className="w-24" placeholder="Age" value={p.age} onChange={(e) => updatePerson(i, { age: e.target.value.replace(/\D/g, "") })} />
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Checkbox checked={p.usesTobacco} onCheckedChange={(v) => updatePerson(i, { usesTobacco: v === true })} />
                  Uses tobacco
                </label>
                {i > 0 && (
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove person ${i + 1}`} onClick={() => setPeople((l) => l.filter((_, j) => j !== i))}>
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </div>
            ))}
            {people.length < 8 && (
              <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={() => setPeople((l) => [...l, { age: "", usesTobacco: false }])}>
                <Plus aria-hidden /> Add a person
              </Button>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit" disabled={loading}>
              {loading ? <><Loader2 className="animate-spin" aria-hidden /> Checking HealthCare.gov…</> : "Compare my options"}
            </Button>
            <span className="text-xs text-muted-foreground">We don&apos;t save these answers.</span>
          </div>
        </form>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result && "needsCounty" in result && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">That ZIP code covers more than one county. Which is yours?</p>
            <div className="flex flex-wrap gap-2">
              {result.counties.map((c) => (
                <Button key={c.fips} variant="outline" size="sm" onClick={() => { setCountyFips(c.fips); compare(c.fips); }}>
                  {c.name}
                </Button>
              ))}
            </div>
          </div>
        )}

        {result && "supported" in result && !result.supported && <Unsupported result={result} />}
        {result && "supported" in result && result.supported && <Results result={result} />}
      </CardContent>
    </Card>
  );
}

function Unsupported({ result }: { result: UnsupportedState }) {
  return (
    <Alert variant="info">
      <AlertDescription className="space-y-2">
        <p>
          {result.state} runs its own insurance marketplace{result.exchangeName ? `, ${result.exchangeName}` : ""}, so its plans
          aren&apos;t on HealthCare.gov. You can compare plans and see your savings there.
        </p>
        {result.exchangeUrl && (
          <a href={result.exchangeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline">
            Go to {result.exchangeName ?? "your state's marketplace"} <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </AlertDescription>
    </Alert>
  );
}

function Results({ result }: { result: Comparison }) {
  const metals = (["Bronze", "Silver", "Gold"] as const).filter((m) => result.cheapestByMetal[m] !== undefined);
  return (
    <div className="space-y-5">
      {result.likelyMedicaid && (
        <Alert variant="success">
          <AlertDescription>
            Based on this income, some or all of your household may qualify for Medicaid or CHIP, which usually costs little or nothing.
            Check when you apply at HealthCare.gov.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-muted/40 p-4">
          <p className="text-sm text-muted-foreground">COBRA</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            {result.cobraMonthly !== null ? <>{money(result.cobraMonthly)}<span className="text-base font-normal text-muted-foreground">/mo</span></> : "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{result.cobraMonthly !== null ? "From your COBRA notice" : "Add your COBRA price to see the difference"}</p>
        </div>
        <div className="rounded-xl border border-primary/30 bg-secondary p-4">
          <p className="text-sm text-secondary-foreground">Marketplace, {result.year} plans</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            {result.cheapest ? <>from {money(result.cheapest.monthly)}<span className="text-base font-normal text-muted-foreground">/mo</span></> : "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {result.monthlyTaxCredit > 0 ? `After an estimated ${money(result.monthlyTaxCredit)}/mo tax credit` : "No tax credit estimated at this income"}
            {result.cheapest ? ` · cheapest is ${result.cheapest.metal}` : ""}
          </p>
        </div>
      </div>

      {result.monthlySavings !== null && result.monthlySavings > 0 && (
        <p className="rounded-lg bg-signal-subtle px-4 py-3 text-sm text-foreground">
          The lowest-priced Marketplace plan costs about <strong className="text-signal-text">{money(result.monthlySavings)} less per month</strong> than COBRA
          ({money(result.monthlySavings * 12)} over a year). Lower-priced plans often have higher deductibles, so compare what you&apos;d pay when you use care.
        </p>
      )}

      {metals.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center">
          {metals.map((m) => (
            <div key={m} className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">{m} from</p>
              <p className="font-mono text-base font-medium tabular-nums text-foreground">{money(result.cheapestByMetal[m]!)}</p>
            </div>
          ))}
        </div>
      )}

      {result.plans ? <PlanList plans={result.plans} /> : <LockedPlans count={result.planCount} />}

      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-lg border border-border p-4">
          <p className="mb-1.5 font-medium text-foreground">COBRA keeps</p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>The same plan, doctors and network</li>
            <li>What you&apos;ve already paid toward this year&apos;s deductible</li>
            <li>Retroactive coverage if you elect within 60 days</li>
          </ul>
        </div>
        <div className="rounded-lg border border-border p-4">
          <p className="mb-1.5 font-medium text-foreground">A Marketplace plan usually means</p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>A lower monthly price with the tax credit</li>
            <li>A new network: check your doctors and medicines</li>
            <li>A deductible that starts again from zero</li>
          </ul>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Estimates from HealthCare.gov for {result.year} plans in {result.countyName}. Your actual price and tax credit are set when you
        apply, based on the details you report. This compares options; it isn&apos;t a recommendation. You can apply at{" "}
        <a href="https://www.healthcare.gov" target="_blank" rel="noopener noreferrer" className="underline">HealthCare.gov</a> within 60 days of
        losing coverage: <Link href="/app/deadlines" className="underline">see your deadline</Link>.
      </p>
    </div>
  );
}

function PlanList({ plans }: { plans: PlanSummary[] }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{plans.length} plans, lowest price first</p>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {plans.slice(0, 30).map((p) => (
          <li key={p.id} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{p.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Badge variant="neutral">{p.metal}</Badge>
                <span>{p.issuer}</span>
                <span>· {p.type}</span>
                {p.deductible !== null && <span>· Deductible {money(p.deductible)}</span>}
                {p.outOfPocketMax !== null && <span>· Out-of-pocket max {money(p.outOfPocketMax)}</span>}
                {p.rating !== null && <span>· {p.rating}/5 rating</span>}
                {p.hsaEligible && <span>· HSA-eligible</span>}
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-mono text-lg font-medium tabular-nums text-foreground">{money(p.monthly)}<span className="text-xs text-muted-foreground">/mo</span></p>
              {p.monthlyBeforeCredit !== p.monthly && (
                <p className="text-xs text-muted-foreground line-through">{money(p.monthlyBeforeCredit)}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LockedPlans({ count }: { count: number }) {
  return (
    <div className="relative min-h-44 overflow-hidden rounded-xl border border-border">
      <div aria-hidden className="pointer-events-none select-none space-y-3 p-4 opacity-40 blur-[3px]">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="space-y-1.5">
              <div className="h-3 w-48 rounded bg-muted-foreground/40" />
              <div className="h-2.5 w-64 rounded bg-muted-foreground/25" />
            </div>
            <div className="h-5 w-16 rounded bg-muted-foreground/40" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/70 p-4 text-center">
        <p className="flex max-w-sm items-start gap-1.5 text-sm font-medium text-foreground">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden /> See all {count} plans with prices, deductibles and ratings
        </p>
        <Button asChild size="sm">
          <Link href="/pricing">Get the Transition Pass</Link>
        </Button>
        <p className="text-xs text-muted-foreground">${PASS_PRICE_USD} once for {PASS_DAYS} days. Never renews.</p>
      </div>
    </div>
  );
}
