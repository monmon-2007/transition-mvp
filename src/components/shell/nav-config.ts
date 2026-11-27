import type { LucideIcon } from "lucide-react";
import { BriefcaseBusiness, CalendarClock, FileText, LayoutDashboard, ScrollText, Wallet } from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Shorter label for the mobile tab bar, if needed. */
  shortLabel?: string;
};

/**
 * Single source of truth for app navigation (sidebar + mobile tab bar).
 */
export const appNav: NavItem[] = [
  { label: "Overview", shortLabel: "Home", href: "/app", icon: LayoutDashboard },
  { label: "Deadlines", href: "/app/deadlines", icon: CalendarClock },
  { label: "Severance", href: "/app/severance", icon: ScrollText },
  { label: "Money", href: "/app/money", icon: Wallet },
  { label: "Resume", href: "/app/resume", icon: FileText },
  { label: "Offer", href: "/app/offer", icon: BriefcaseBusiness },
];

export function isActive(href: string, current: string | null | undefined) {
  if (!current) return false;
  if (href === "/app") return current === "/app";
  return current === href || current.startsWith(href + "/");
}
