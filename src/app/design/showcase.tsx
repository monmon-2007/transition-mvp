"use client";

import * as React from "react";
import { Bell, CalendarClock, FileText, Inbox, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupOption } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Stat, StatGroup } from "@/components/ui/stat";
import { Toaster, toast } from "@/components/ui/sonner";
import { AppShell } from "@/components/shell";
import { ThemeToggle } from "@/components/shell/theme-toggle";

const swatches: { name: string; token: string; fg?: string }[] = [
  { name: "background", token: "--background", fg: "--foreground" },
  { name: "card", token: "--card", fg: "--card-foreground" },
  { name: "muted", token: "--muted", fg: "--muted-foreground" },
  { name: "secondary", token: "--secondary", fg: "--secondary-foreground" },
  { name: "accent", token: "--accent", fg: "--accent-foreground" },
  { name: "primary", token: "--primary", fg: "--primary-foreground" },
  { name: "success", token: "--success", fg: "--success-foreground" },
  { name: "warning", token: "--warning", fg: "--warning-foreground" },
  { name: "destructive", token: "--destructive", fg: "--destructive-foreground" },
  { name: "border", token: "--border" },
  { name: "input", token: "--input" },
  { name: "ring", token: "--ring" },
];

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("grid gap-4", className)}>
      <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

/** Every primitive, once. Rendered inside a .light and a .dark panel. */
function Gallery({ scheme }: { scheme: "light" | "dark" }) {
  const [progress, setProgress] = React.useState(40);
  const id = scheme; // keep ids unique across the two panels

  return (
    <div className="grid gap-12">
      <Section title="Palette">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {swatches.map((s) => (
            <div key={s.name} className="overflow-hidden rounded-lg border border-border">
              <div
                className="flex h-14 items-end px-3 pb-2 text-xs font-medium"
                style={{ background: `var(${s.token})`, color: s.fg ? `var(${s.fg})` : undefined }}
              >
                {s.fg ? "Aa" : ""}
              </div>
              <div className="bg-card px-3 py-2 font-mono text-[11px] text-muted-foreground">{s.name}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <div className="grid gap-3">
          <p className="text-[32px] font-semibold leading-10 tracking-tight">You have 23 days to sign.</p>
          <p className="text-2xl font-semibold tracking-tight">Severance agreement review</p>
          <p className="text-lg font-semibold tracking-tight">What this clause means for you</p>
          <p className="max-w-prose text-[15px] leading-relaxed">
            Body text is Geist at 15px with relaxed leading. Plain words, short sentences, one idea per paragraph — people reading this
            are under stress.
          </p>
          <p className="text-sm text-muted-foreground">Secondary text — muted foreground, 14px.</p>
          <p className="font-mono text-sm tabular-nums">$18,450.00 · COBRA $612/mo · 2026-12-18</p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" variant="outline" aria-label="Add">
            <Plus aria-hidden="true" />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Notifications">
            <Bell aria-hidden="true" />
          </Button>
          <Button disabled>Disabled</Button>
          <Button variant="outline">
            <CalendarClock aria-hidden="true" /> With icon
          </Button>
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge variant="neutral">Neutral</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="success">On track</Badge>
          <Badge variant="warning">Due in 5 days</Badge>
          <Badge variant="destructive">Overdue</Badge>
          <Badge variant="solid">90-day pass</Badge>
        </div>
      </Section>

      <Section title="Form fields">
        <form className="grid gap-5" onSubmit={(e) => e.preventDefault()}>
          <Field label="Last day of work" hint="The date on your separation letter." required>
            <Input type="date" />
          </Field>
          <Field label="Severance offered" hint="Gross amount, before taxes.">
            <Input inputMode="decimal" placeholder="$0" />
          </Field>
          <Field label="Work email" error="Enter an email like name@company.com.">
            <Input type="email" defaultValue="name@" />
          </Field>
          <Field label="State" hint="Unemployment rules depend on where you worked.">
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Choose a state" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ca">California</SelectItem>
                <SelectItem value="ny">New York</SelectItem>
                <SelectItem value="tx">Texas</SelectItem>
                <SelectItem value="wa">Washington</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Notes for your lawyer">
            <Textarea placeholder="Anything that felt off about the agreement…" />
          </Field>
          <Field label="Disabled field" disabled>
            <Input placeholder="Not editable" />
          </Field>
        </form>
      </Section>

      <Section title="Choice controls">
        <div className="grid gap-5">
          <Field label="I received a written severance agreement" orientation="horizontal" hint="We'll walk through it clause by clause.">
            <Checkbox defaultChecked />
          </Field>
          <Field label="Email me before each deadline" orientation="horizontal">
            <Switch defaultChecked />
          </Field>
          <Field label="Health coverage after your last day" group>
            <RadioGroup defaultValue="cobra">
              <RadioGroupOption value="cobra" label="COBRA" description="Keep your current plan, usually at full price." />
              <RadioGroupOption value="aca" label="Marketplace (ACA)" description="Job loss opens a 60-day special enrollment window." />
              <RadioGroupOption value="spouse" label="Spouse or partner's plan" />
            </RadioGroup>
          </Field>
        </div>
      </Section>

      <Section title="Cards & stats">
        <Card>
          <CardHeader>
            <CardTitle>Runway</CardTitle>
            <CardDescription>Based on severance, savings and expected unemployment.</CardDescription>
            <CardAction>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="Runway options">
                    <MoreHorizontal aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Runway</DropdownMenuLabel>
                  <DropdownMenuItem>
                    <FileText aria-hidden="true" /> Export PDF
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive">
                    <Trash2 aria-hidden="true" /> Reset numbers
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardAction>
          </CardHeader>
          <CardContent>
            <StatGroup>
              <Stat label="Months covered" value="7.5" trend={{ direction: "up", label: "+1.2 mo" }} hint="vs. last week" />
              <Stat label="Monthly burn" value="$4,180" trend={{ direction: "down", label: "−$320", sentiment: "positive" }} />
              <Stat label="Unemployment" value="$450/wk" trend={{ direction: "flat", label: "Pending" }} />
            </StatGroup>
          </CardContent>
          <CardFooter className="border-t border-border pt-6">
            <Button variant="outline" size="sm">
              Adjust assumptions
            </Button>
          </CardFooter>
        </Card>
      </Section>

      <Section title="Alerts">
        <div className="grid gap-3">
          <Alert>
            <AlertTitle>COBRA election window</AlertTitle>
            <AlertDescription>You have 60 days from your coverage end date to elect COBRA.</AlertDescription>
          </Alert>
          <Alert variant="success">
            <AlertTitle>Unemployment claim filed</AlertTitle>
            <AlertDescription>We&apos;ll remind you to certify every week.</AlertDescription>
          </Alert>
          <Alert variant="warning">
            <AlertTitle>Signing deadline in 5 days</AlertTitle>
            <AlertDescription>Don&apos;t sign before you&apos;ve reviewed the release-of-claims clause.</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <AlertTitle>Deadline passed</AlertTitle>
            <AlertDescription>The 45-day review period ended yesterday. Talk to an employment lawyer.</AlertDescription>
          </Alert>
        </div>
      </Section>

      <Section title="Progress & loading">
        <div className="grid gap-4">
          <div className="grid gap-2">
            <div className="flex justify-between text-sm">
              <span id={`${id}-p`}>Day 1 checklist</span>
              <span className="tabular-nums text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} aria-labelledby={`${id}-p`} />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setProgress((p) => Math.max(0, p - 20))}>
                −20
              </Button>
              <Button size="sm" variant="outline" onClick={() => setProgress((p) => Math.min(100, p + 20))}>
                +20
              </Button>
            </div>
          </div>
          <Progress value={85} tone="success" aria-label="Severance review complete" />
          <Progress value={60} tone="warning" aria-label="Time used to sign" />
          <Separator />
          <div className="grid gap-3" aria-busy="true" aria-label="Loading">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </div>
      </Section>

      <Section title="Empty state">
        <EmptyState
          icon={<Inbox />}
          title="No deadlines yet"
          description="Add your last day of work and we'll build your deadline calendar: COBRA, unemployment, 401(k) and the signing window."
          action={<Button size="sm">Add last day</Button>}
        />
      </Section>

      <Section title="Tabs">
        <Tabs defaultValue="summary">
          <TabsList>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="clauses">Clauses</TabsTrigger>
            <TabsTrigger value="questions">Questions</TabsTrigger>
          </TabsList>
          <TabsContent value="summary" className="text-sm leading-relaxed text-muted-foreground">
            Plain-language summary of the agreement goes here.
          </TabsContent>
          <TabsContent value="clauses" className="text-sm leading-relaxed text-muted-foreground">
            Clause-by-clause explanations.
          </TabsContent>
          <TabsContent value="questions" className="text-sm leading-relaxed text-muted-foreground">
            Questions to ask HR before signing.
          </TabsContent>
        </Tabs>
      </Section>

      <Section title="Overlays">
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Mark the agreement as signed?</DialogTitle>
                <DialogDescription>We&apos;ll stop the signing countdown and start your revocation window (7 days).</DialogDescription>
              </DialogHeader>
              <Field label="Date signed">
                <Input type="date" />
              </Field>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button>Mark as signed</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Open sheet</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Deadline details</SheetTitle>
                <SheetDescription>COBRA election — due Jan 24, 2027.</SheetDescription>
              </SheetHeader>
              <SheetBody className="text-sm leading-relaxed text-muted-foreground">
                Your employer must send the COBRA notice within 44 days of your coverage ending. You then have 60 days to elect.
              </SheetBody>
              <SheetFooter>
                <Button>Add to calendar</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline">Hover or focus me</Button>
            </TooltipTrigger>
            <TooltipContent>Supplementary detail only — never the sole source of key info.</TooltipContent>
          </Tooltip>

          <Button variant="outline" onClick={() => toast("Draft saved")}>
            Toast
          </Button>
          <Button variant="outline" onClick={() => toast.success("Deadline added", { description: "We'll remind you 3 days before." })}>
            Success toast
          </Button>
          <Button
            variant="outline"
            onClick={() => toast.error("Couldn't save", { description: "Check your connection and try again." })}
          >
            Error toast
          </Button>
        </div>
      </Section>
    </div>
  );
}

function ShellDemo() {
  return (
    <AppShell user={{ name: "Jordan Lee", email: "jordan@example.com" }} activeHref="/app/deadlines" title="Deadlines">
      <PageHeader
        eyebrow="Day 4 of 30"
        title="Deadlines"
        description="Everything with a date attached, in the order it matters."
        actions={<Button size="sm">Add deadline</Button>}
      />
      <div className="grid gap-3">
        {[
          { t: "Sign or decline severance", d: "Dec 9", v: "warning" as const, l: "14 days" },
          { t: "File for unemployment", d: "Nov 28", v: "destructive" as const, l: "3 days" },
          { t: "Elect COBRA", d: "Jan 24", v: "success" as const, l: "60 days" },
        ].map((r) => (
          <Card key={r.t} className="flex-row items-center justify-between gap-4 px-5 py-4">
            <div className="grid gap-0.5">
              <p className="text-sm font-medium">{r.t}</p>
              <p className="text-[13px] text-muted-foreground">Due {r.d}</p>
            </div>
            <Badge variant={r.v}>{r.l}</Badge>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}

function Frame({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <figure className="grid gap-2">
      <figcaption className="text-xs font-medium text-muted-foreground">{label}</figcaption>
      <div
        className={cn("overflow-auto rounded-xl border border-border shadow-raised", className)}
        style={{ "--shell-h": "560px", height: 560 } as React.CSSProperties}
      >
        {children}
      </div>
    </figure>
  );
}

export function Showcase() {
  return (
    <div className="bg-background text-foreground">
      <Toaster />
      <div className="mx-auto grid max-w-[1400px] gap-12 px-4 py-10 sm:px-8">
        <PageHeader
          eyebrow="NovaPivots design system"
          title="Foundation"
          description="Tokens, primitives and the app shell. Each panel below forces a theme; the toggle switches the page (and portaled overlays like dialogs, menus and toasts)."
          actions={
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              Page theme <ThemeToggle />
            </div>
          }
          className="border-b border-border"
        />

        <div className="grid gap-6 xl:grid-cols-2">
          {(["light", "dark"] as const).map((scheme) => (
            <div key={scheme} className={cn(scheme, "rounded-2xl border border-border bg-background p-5 text-foreground sm:p-8")}>
              <h2 className="mb-8 text-lg font-semibold capitalize tracking-tight">{scheme}</h2>
              <Gallery scheme={scheme} />
            </div>
          ))}
        </div>

        <section className="grid gap-6">
          <div className="grid gap-1">
            <h2 className="text-xl font-semibold tracking-tight">App shell</h2>
            <p className="text-sm text-muted-foreground">
              Sidebar at ≥ 768px of shell width, bottom tab bar below. Breakpoints are container queries, so these frames show both.
            </p>
          </div>
          {(["light", "dark"] as const).map((scheme) => (
            <div key={scheme} className={cn(scheme, "grid gap-6 rounded-2xl bg-background p-4 text-foreground lg:grid-cols-[1fr_375px]")}>
              <Frame label={`Desktop · ${scheme}`}>
                <ShellDemo />
              </Frame>
              <Frame label={`Mobile · ${scheme}`} className="mx-auto w-full max-w-[375px]">
                <ShellDemo />
              </Frame>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
