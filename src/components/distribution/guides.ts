/** Public guide pages. The sitemap and /tools list whatever is here. */

export type GuideSlug = "what-to-do-after-a-layoff" | "is-my-severance-offer-fair";

export type GuideDef = {
  slug: GuideSlug;
  /** Mirrors what people search for. */
  h1: string;
  title: string;
  description: string;
  short: string;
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
};

export const GUIDE_LIST: GuideDef[] = Object.values(GUIDES);

export const guidePath = (slug: GuideSlug) => `/guides/${slug}`;
