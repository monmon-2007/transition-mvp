import type { Metadata } from "next";

/** The page is a client component, so its metadata lives here. */
export const metadata: Metadata = {
  title: "Sign in or create an account",
  alternates: { canonical: "/login" },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
