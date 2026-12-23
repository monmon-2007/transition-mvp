/**
 * Made-up WARN data for tests, frozen here so the daily refresh of src/data/warn can't change
 * what the tests expect. Same shape as the live files.
 */
import notices from "./notices.json";
import companies from "./companies.json";
import changes from "./changes.json";
import type { WarnDataset } from "../types";

export const SAMPLE_DATA = {
  meta: notices.meta,
  notices: notices.notices,
  companies: companies.companies,
  changes: changes.changes,
} as unknown as WarnDataset;
