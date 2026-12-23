/**
 * Shapes of src/data/warn/*.json, written by scripts/warn/pipeline.py (schema_version 1).
 * Keep in step with scripts/warn/warnlib/output.py.
 */

import type { WarnStateCode } from "../states";

export type WarnOrigin = "state-direct" | "warn-feed";
export type WarnStatus = "current" | "amended" | "no-longer-listed";

export type WarnFiling = {
  company_as_filed: string;
  location_as_filed: string | null;
  /** Street address of the site. Absent in data written before 23 Dec 2026, like `relation`. */
  site_address?: string | null;
  /** How this filing relates to the earlier ones: only an amendment replaces a count. */
  relation?: "original" | "additional-site" | "additional-round" | "amendment";
  notice_date: string | null;
  notice_date_precision: "day" | "month" | null;
  effective_date: string | null;
  employees_affected: number | null;
  notice_type: string | null;
  origin: WarnOrigin;
};

export type LayoffsFyiAnnotation = { industry: string | null; url: string | null; note: string | null; checked_on: string | null };

export type WarnNotice = {
  notice_id: string;
  state: WarnStateCode;
  company_as_filed: string;
  company_canonical: string;
  company_key: string;
  company_slug: string;
  dba: string | null;
  location_as_filed: string | null;
  city: string | null;
  county: string | null;
  /** Headline count: sites and rounds added up, amendments replacing what they amend. */
  employees_affected: number | null;
  /** Largest total at any point; the indexing gate uses it. */
  employees_max: number | null;
  /** The original filing's notice date. */
  notice_date: string | null;
  notice_date_precision: "day" | "month" | null;
  /** The latest filing's effective date. */
  effective_date: string | null;
  notice_type: string | null;
  closure: boolean;
  source_name: string;
  source_url: string;
  origin: WarnOrigin;
  first_seen: string;
  /** Written only when the notice changes or drops out; see meta.sources[...].last_success. */
  last_seen: string;
  status: WarnStatus;
  /** "{state}-{effective date}" (or "{state}-notice-{notice date}"), unique per company. */
  url_key: string;
  url_aliases: string[];
  previous_ids: string[];
  filings: WarnFiling[];
  updated_on: string;
  /** The pipeline's gates passed. The site adds render-time conditions (see gates.ts). */
  indexable: boolean;
  not_indexable_reasons: string[];
  indexed_since: string | null;
  layoffsfyi: LayoffsFyiAnnotation | null;
  tech: boolean;
};

export type WarnSourceMeta = {
  status: string;
  reason?: string;
  rows?: number;
  last_success?: string | null;
  agency?: string;
  url?: string;
  release_tag?: string;
  published_on?: string;
  license_spdx?: string;
  credit?: string;
  suspicious?: string;
};

export type WarnMeta = {
  schema_version: number;
  fixture: boolean;
  generated_on: string;
  data_changed_on: string;
  states?: string[];
  sources?: Record<string, WarnSourceMeta>;
  counts?: Record<string, unknown>;
  index_budget?: number;
  credit?: string;
};

export type WarnCompany = {
  company_slug: string;
  company_key: string;
  company_canonical: string;
  names_as_filed: string[];
  states: WarnStateCode[];
  primary_state: WarnStateCode;
  notice_ids: string[];
  notice_count: number;
  latest_notice_date: string | null;
  latest_effective_date: string | null;
  first_seen: string | null;
  updated_on: string | null;
  indexable: boolean;
  layoffsfyi: LayoffsFyiAnnotation | null;
  tech: boolean;
};

export type WarnChangeKind = "added" | "amended" | "updated" | "no-longer-listed" | "relisted" | "removed";

export type WarnChange = {
  date: string;
  kind: WarnChangeKind;
  notice_id: string;
  state: WarnStateCode;
  company_key: string | null;
  company_slug: string | null;
  url_key: string | null;
  fields?: Record<string, [unknown, unknown]>;
};

export type WarnDataset = {
  meta: WarnMeta;
  notices: WarnNotice[];
  companies: WarnCompany[];
  changes: WarnChange[];
};
