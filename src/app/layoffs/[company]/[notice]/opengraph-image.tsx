import { getNotice, WARN_META } from "@/components/distribution/warn/data";
import { displayName } from "@/components/distribution/warn/names";
import { noticeOgImage, OG_SIZE } from "@/components/distribution/share/og";
import { WARN_STATES } from "@/components/distribution/states";

export const alt = "The deadlines that follow this WARN notice, with sources";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ company: string; notice: string }> }) {
  const { company, notice } = await params;
  const n = getNotice(company, notice)?.notice;
  return noticeOgImage({
    company: n ? displayName(n.company_canonical) : "WARN notice",
    employees: n?.employees_affected ?? null,
    effectiveDate: n?.effective_date ?? null,
    stateName: n ? WARN_STATES[n.state].name : "",
    sample: WARN_META.fixture,
  });
}
