/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck -- deliberate: the pipeline writes megabytes of JSON, and letting TypeScript infer
// a type for it adds seconds and hundreds of MB to every type-check. data.ts types it by hand.
import notices from "../../../data/warn/notices.json";
import companies from "../../../data/warn/companies.json";
import changes from "../../../data/warn/changes.json";

/** @type {any} */
const raw = { notices, companies, changes };
export default raw;
