import type { Metadata } from "next";

export const metadata: Metadata = {
  // Embeds duplicate the /tools pages, which are the canonical, indexed versions.
  robots: { index: false, follow: true },
};

/**
 * Frame for calculators embedded on other sites. The root layout renders the site header
 * and the cookie banner on every page; inside an iframe they're hidden here.
 * Integration note: /embed must be public (AuthProvider PUBLIC_PATHS) and exempt from the
 * middleware's X-Frame-Options: DENY / frame-ancestors 'none', or no other site can frame it.
 */
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{`[data-slot="site-header"],[aria-label="Cookie consent"]{display:none!important}`}</style>
      <div data-embed-root className="bg-background p-3 sm:p-4">
        {children}
      </div>
    </>
  );
}
