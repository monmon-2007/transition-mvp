"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { appNav, isActive, type NavItem } from "./nav-config";
import { AccountMenu, type ShellUser } from "./account-menu";
import { ThemeToggle } from "./theme-toggle";
import { LogoLockup } from "@/components/Logo";

export type AppShellProps = {
  children: React.ReactNode;
  user: ShellUser;
  nav?: NavItem[];
  /** Override the active route (defaults to the current pathname). */
  activeHref?: string;
  /** Shown in the top bar (page title or breadcrumb). */
  title?: React.ReactNode;
  onSignOut?: () => void;
  className?: string;
};

/**
 * App frame: left sidebar on wide screens, bottom tab bar on narrow ones,
 * top bar with theme toggle + account menu.
 *
 * Breakpoints are container queries on the shell itself (@container/shell),
 * so it behaves the same full-page and inside a preview frame. Height comes
 * from --shell-h (defaults to 100dvh); a scrolling parent frame can set it.
 */
export function AppShell({ children, user, nav = appNav, activeHref, title, onSignOut, className }: AppShellProps) {
  const pathname = usePathname();
  const current = activeHref ?? pathname;

  return (
    <TooltipProvider>
      <div data-slot="app-shell" className={cn("@container/shell bg-background text-foreground", className)}>
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-card px-3 py-2 text-sm font-medium shadow-raised focus:not-sr-only focus:absolute focus:left-3 focus:top-3"
        >
          Skip to content
        </a>
        <div className="flex min-h-[var(--shell-h,100dvh)]">
          {/* Sidebar (wide) */}
          <aside className="sticky top-0 hidden h-[var(--shell-h,100dvh)] w-60 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground @3xl/shell:flex">
            <div className="flex h-14 items-center px-5">
              <Wordmark />
            </div>
            <nav aria-label="Main" className="flex-1 px-3 py-2">
              <ul className="grid gap-0.5">
                {nav.map((item) => {
                  const active = isActive(item.href, current);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                          active
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <item.icon className="size-4 shrink-0" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="border-t border-border px-5 py-4 text-xs leading-relaxed text-muted-foreground">
              Not legal or financial advice.
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            {/* Top bar */}
            <header
              data-slot="app-topbar"
              className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-sm @3xl/shell:px-8"
            >
              <div className="@3xl/shell:hidden">
                <Wordmark />
              </div>
              <div className="min-w-0 flex-1 truncate text-sm font-medium text-muted-foreground @max-3xl/shell:sr-only">
                {title}
              </div>
              <div className="ml-auto flex items-center gap-1.5">
                <ThemeToggle />
                <AccountMenu user={user} onSignOut={onSignOut} />
              </div>
            </header>

            <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none @3xl/shell:px-8 @3xl/shell:py-8">
              <div className="mx-auto w-full max-w-5xl">{children}</div>
            </main>

            {/* Bottom tab bar (narrow) */}
            <nav
              aria-label="Main"
              className="sticky bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm @3xl/shell:hidden"
            >
              <ul className="grid" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
                {nav.map((item) => {
                  const active = isActive(item.href, current);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                          active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <item.icon className="size-5" aria-hidden="true" strokeWidth={active ? 2.25 : 1.75} />
                        <span className="max-w-full truncate px-0.5">{item.shortLabel ?? item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}

function Wordmark() {
  return (
    <Link href="/" aria-label="novapivots home" className="rounded-md text-[15px]">
      <LogoLockup size={26} />
    </Link>
  );
}
