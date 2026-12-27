import { getCompany, getCompanyNotices, WARN_META } from "@/components/distribution/warn/data";
import { displayName } from "@/components/distribution/warn/names";
import { listed } from "@/components/distribution/warn/queries";
import { noticeOgImage, OG_SIZE } from "@/components/distribution/share/og";
import { WARN_STATES } from "@/components/distribution/states";

export const alt = "WARN notices and the deadlines they trigger, with sources";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ company: string }> }) {
  const { company } = await params;
  const c = getCompany(company);
  const notices = getCompanyNotices(company);
  const latest = listed(notices)[0] ?? notices[0];
  return noticeOgImage({
    company: c ? displayName(c.company_canonical) : "WARN notices",
    employees: latest?.employees_affected ?? null,
    effectiveDate: latest?.effective_date ?? null,
    stateName: latest ? WARN_STATES[latest.state].name : "",
    sample: WARN_META.fixture,
  });
}
