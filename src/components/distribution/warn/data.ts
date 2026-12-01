/**
 * The WARN dataset as the pages see it (src/data/warn, written by scripts/warn/pipeline.py).
 * Server-side only: import it from server components, route handlers and metadata routes.
 */

import raw from "./raw-data.js";
import * as q from "./queries";
import type { WarnStateCode } from "../states";
import type { WarnChange, WarnCompany, WarnDataset, WarnMeta, WarnNotice } from "./types";

const files = raw as {
  notices: { meta: WarnMeta; notices: WarnNotice[] };
  companies: { companies: WarnCompany[] };
  changes: { changes: WarnChange[] };
};

export const WARN_DATA: WarnDataset = {
  meta: files.notices.meta,
  notices: files.notices.notices,
  companies: files.companies.companies,
  changes: files.changes.changes,
};

export const WARN_META = WARN_DATA.meta;

export const getCompany = (slug: string) => q.findCompany(WARN_DATA, slug);
export const getCompanyNotices = (slug: string) => q.companyNotices(WARN_DATA, slug);
export const getNotice = (slug: string, key: string) => q.findNotice(WARN_DATA, slug, key);
export const getStateNotices = (code: WarnStateCode) => q.stateNotices(WARN_DATA, code);
export const getNoticeChanges = (n: WarnNotice) => q.noticeChanges(WARN_DATA, n);
export const getLastChecked = (n: WarnNotice) => q.lastChecked(WARN_DATA, n);
export const allNotices = () => [...WARN_DATA.notices].sort(q.byNewest);
export const allCompanies = () => WARN_DATA.companies;
