/**
 * Where public pages send someone who wants to upload an agreement. Uploading needs a free
 * account: this opens sign-up and continues to /agreement afterwards. Anyone already signed in
 * goes straight there.
 */
export const AGREEMENT_START_HREF = "/login?mode=register&next=%2Fagreement";

/** The public example of a finished result (src/app/example-severance-agreement). */
export const EXAMPLE_PATH = "/example-severance-agreement";
