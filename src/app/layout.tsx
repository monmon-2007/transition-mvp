import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { AuthProvider, AuthGate } from "../components/auth/AuthProvider";
import Header from "../components/Header";
import PostHogProvider from "../components/PostHogProvider";
import CookieConsent from "../components/CookieConsent";
import VercelAnalytics from "../components/VercelAnalytics";
import { SITE_URL } from "@/components/distribution/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Display face for headings and the wordmark. */
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

/**
 * Site-wide defaults. No canonical or og:url here: Next.js passes both down to every page that
 * doesn't set its own, which told search engines that /pricing, /trust and others were copies of
 * the homepage. Each public page sets its own canonical. Pages without their own og:title reuse
 * their title and description. The share image is src/app/opengraph-image.tsx.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "NovaPivots: your layoff deadlines and severance agreement, explained",
    template: "%s | NovaPivots",
  },
  description:
    "Laid off? See your severance, COBRA, unemployment, equity and visa dates in order, with the source for each one, and what your severance agreement says in plain language. Free to start.",
  authors: [{ name: "NovaPivots" }],
  creator: "NovaPivots",
  publisher: "NovaPivots",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "NovaPivots",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#1f4d3a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="NovaPivots" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} antialiased`}
      >
        <AuthProvider>
          <PostHogProvider>
            <Suspense fallback={<div />}>
              <AuthGate>
                <Header />
                {children}
              </AuthGate>
            </Suspense>
          </PostHogProvider>
          <CookieConsent />
        </AuthProvider>
        <VercelAnalytics />
      </body>
    </html>
  );
}
