import { ImageResponse } from "next/og";
import { SHARE_IMAGE } from "@/components/distribution/site";

export const alt = SHARE_IMAGE.alt;
export const size = { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height };
export const contentType = "image/png";

const TOPICS = ["Exact words", "Every date", "Questions to ask", "A brief for a lawyer"];

/** The image shown when a NovaPivots link is shared. Colors are the light theme's, as hex. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f4f1ea", padding: 72, color: "#1d2620" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="11" fill="#1f4d3a" />
            <path d="M11 30 C11 22.5 14 20 20 20 C26 20 29 17.5 29 11" stroke="#f4f1ea" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 5.6" />
            <circle cx="11" cy="30" r="3" fill="#f4f1ea" />
            <path d="M29 6.5 V16" stroke="#e8743b" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M29.6 7 L35.5 10 L29.6 13 Z" fill="#e8743b" stroke="#e8743b" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 42, letterSpacing: -1 }}>novapivots</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 68, lineHeight: 1.1, letterSpacing: -2.5 }}>
          <span>Got a severance agreement?</span>
          <span>Know what to ask before you sign.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ display: "flex", gap: 14 }}>
            {TOPICS.map((topic) => (
              <span key={topic} style={{ background: "#dfe7df", color: "#1f4d3a", borderRadius: 999, padding: "10px 24px", fontSize: 27 }}>{topic}</span>
            ))}
          </div>
          <span style={{ fontSize: 28, color: "#586159" }}>Your own agreement, explained clause by clause. Free to start.</span>
        </div>
      </div>
    ),
    size,
  );
}
