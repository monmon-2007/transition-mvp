/** Public guide pages. The sitemap and /tools list whatever is here. */

import { NY_SEVERANCE } from "@/lib/rules/nySeverance";

export type GuideSlug = "what-to-do-after-a-layoff" | "is-my-severance-offer-fair" | "new-york-severance-agreement";

export type GuideDef = {
  slug: GuideSlug;
  /** Mirrors what people search for. */
  h1: string;
  title: string;
  description: string;
  short: string;
  /** When its own sources were last checked, if that differs from the site-wide date. */
  checkedOn?: string;
};

export const GUIDES: Record<GuideSlug, GuideDef> = {
  "what-to-do-after-a-layoff": {
    slug: "what-to-do-after-a-layoff",
    h1: "What to do after a layoff",
    title: "What to do after a layoff: first steps in deadline order",
    description:
      "The first steps after a layoff in the order their deadlines arrive: severance, unemployment, final pay, health coverage, visas and equity, each with its official source.",
    short: "The first steps, in the order their deadlines arrive.",
  },
  "is-my-severance-offer-fair": {
    slug: "is-my-severance-offer-fair",
    h1: "Is my severance offer fair?",
    title: "Is my severance offer fair? What the terms mean and what to ask",
    description:
      "What federal law says about severance, what each term in the agreement generally means, and questions to take to an employment lawyer. General information, no verdicts.",
    short: "What each term generally means, and what to ask a lawyer.",
  },
  "new-york-severance-agreement": {
    slug: "new-york-severance-agreement",
    h1: "Severance agreement in New York: how long you have to sign",
    title: "New York severance law: 21 days to decide, 7 to cancel",
    description:
      "New York's No Severance Ultimatums Act, explained for workers: at least 21 days to consider a severance agreement and 7 to cancel, at any age. Work out your dates and see what's unsettled.",
    short: "The new 21-day law, for workers of any age, and what's still unsettled.",
    checkedOn: NY_SEVERANCE.checkedOn,
  },
};

export const GUIDE_LIST: GuideDef[] = Object.values(GUIDES);

export const guidePath = (slug: GuideSlug) => `/guides/${slug}`;
