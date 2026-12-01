import { ImageResponse } from "next/og";
import { longDateText } from "../format";
import { ogTagline } from "./share";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Share image for notice and company pages (report edge 20): public notice data only
 * (company, number affected, effective date) and "The deadlines that start on {date}, with sources".
 */
export function noticeOgImage({
  company,
  employees,
  effectiveDate,
  stateName,
  sample,
}: {
  company: string;
  employees: number | null;
  effectiveDate: string | null;
  stateName: string;
  sample: boolean;
}): ImageResponse {
  const facts = [
    employees != null ? `${employees.toLocaleString("en-US")} ${employees === 1 ? "person" : "people"}` : null,
    stateName,
    effectiveDate ? `effective ${longDateText(effectiveDate)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f4f1ea", padding: 72, color: "#1d2620" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 30, color: "#1f4d3a" }}>
          <span>WARN notice</span>
          {sample ? <span style={{ fontSize: 26, color: "#a8471a" }}>SAMPLE DATA</span> : <span />}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: company.length > 28 ? 64 : 80, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{company}</div>
          <div style={{ fontSize: 38, color: "#586159" }}>{facts}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "4px solid #e8743b", paddingTop: 28 }}>
          <span style={{ fontSize: 34 }}>{ogTagline(effectiveDate)}</span>
          <span style={{ fontSize: 30, color: "#1f4d3a" }}>NovaPivots</span>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
