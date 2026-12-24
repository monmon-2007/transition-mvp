"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Menu, X } from "lucide-react";
import { LogoLockup } from "./Logo";
import { clearUserLocalStorage } from "@/lib/userStorage";
import { AccountMenu, ThemeToggle } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AGREEMENT_START_HREF, EXAMPLE_PATH } from "@/lib/severance/startLink";

const AGREEMENT_PAGES = new Set(["/", "/pricing", EXAMPLE_PATH, "/guides/is-my-severance-offer-fair"]);

/** Header for public pages (landing, pricing, auth, legal). The signed-in app uses AppShell. */
export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Session status can differ between the server render and the first client render;
  // render the neutral state until mounted to avoid a hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => setMobileOpen(false), [pathname]);

  if (pathname === "/app" || pathname?.startsWith("/app/")) return null;

  const signedIn = mounted && status === "authenticated" && !!session?.user;
  const ready = mounted && status !== "loading";

  // The free plan needs no account. On the plan itself, the next step is saving it. Pages about
  // the agreement lead there instead, so the header repeats the page's own main button.
  const start = pathname === "/plan"
    ? { href: "/login?mode=register", label: "Create free account" }
    : pathname && AGREEMENT_PAGES.has(pathname)
    ? { href: AGREEMENT_START_HREF, label: "Upload my agreement" }
    : { href: "/plan", label: "Build my plan" };

  const handleSignOut = async () => {
    // Remove this user's drafts and cached data so the next person on this browser can't see them.
    clearUserLocalStorage();
    await signOut({ redirect: false });
    router.push("/");
  };

  return (
    <TooltipProvider>
      <header
        data-slot="site-header"
        className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70"
      >
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/" aria-label="novapivots home" className="rounded-md text-base">
            <LogoLockup size={30} />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
            <Button asChild variant="ghost" size="sm">
              <Link href="/pricing">Pricing</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/contact">Contact</Link>
            </Button>
            <ThemeToggle />
            {!ready ? (
              <span className="ml-2 h-8 w-24" aria-hidden="true" />
            ) : signedIn ? (
              <>
                <Button asChild size="sm" className="ml-2">
                  <Link href="/app">Open my plan</Link>
                </Button>
                <span className="ml-2">
                  <AccountMenu
                    user={{ name: session!.user!.name || session!.user!.email || "You", email: session!.user!.email ?? undefined }}
                    onSignOut={handleSignOut}
                  />
                </span>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm" className="ml-1">
                  <Link href={start.href}>{start.label}</Link>
                </Button>
              </>
            )}
          </nav>

          <div className="flex items-center gap-1 sm:hidden">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              {mobileOpen ? <X aria-hidden /> : <Menu aria-hidden />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <nav id="mobile-menu" aria-label="Mobile" className="border-t border-border bg-background px-4 py-3 sm:hidden">
            <ul className="grid gap-1 text-sm font-medium">
              <li><Link className="block rounded-md px-2 py-2.5 hover:bg-muted" href="/pricing">Pricing</Link></li>
              <li><Link className="block rounded-md px-2 py-2.5 hover:bg-muted" href="/contact">Contact</Link></li>
              {signedIn ? (
                <>
                  <li><Link className="block rounded-md px-2 py-2.5 hover:bg-muted" href="/app">Open my plan</Link></li>
                  <li><Link className="block rounded-md px-2 py-2.5 hover:bg-muted" href="/profile">Settings</Link></li>
                  <li>
                    <button type="button" onClick={handleSignOut} className="block w-full rounded-md px-2 py-2.5 text-left text-destructive hover:bg-destructive-subtle">
                      Sign out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li><Link className="block rounded-md px-2 py-2.5 hover:bg-muted" href="/login">Sign in</Link></li>
                  <li className="pt-1">
                    <Button asChild className="w-full">
                      <Link href={start.href}>{start.label}</Link>
                    </Button>
                  </li>
                </>
              )}
            </ul>
          </nav>
        )}
      </header>
    </TooltipProvider>
  );
}
