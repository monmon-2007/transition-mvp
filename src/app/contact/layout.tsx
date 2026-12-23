import type { Metadata } from "next";

/** The page is a client component, so its metadata lives here. */
export const metadata: Metadata = {
  title: "Contact",
  description: "Send NovaPivots a question, a correction or a problem to fix.",
  alternates: { canonical: "/contact" },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
