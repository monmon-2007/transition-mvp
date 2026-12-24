"use client";

import { useState, useEffect } from "react";
import { onCookieChoicesOpen, readCookieConsent, saveCookieConsent } from "@/lib/cookieConsent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!readCookieConsent()) {
      // Small delay so it doesn't flash on load
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  // "Cookie choices" links bring the banner back after a choice was made.
  useEffect(() => onCookieChoicesOpen(() => setVisible(true)), []);

  function accept() {
    saveCookieConsent("accepted");
    setVisible(false);
  }

  function decline() {
    saveCookieConsent("declined");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-[200] p-4 sm:p-6"
      role="dialog"
      aria-label="Cookie consent"
    >
      <div className="max-w-lg mx-auto bg-white border border-gray-200 rounded-xl shadow-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex-1 text-sm text-gray-600">
          We count visits without cookies. Can we also use cookies to see how people use the site over time?
          See our{" "}
          <a href="/privacy" className="text-primary hover:underline font-medium">
            Privacy Policy
          </a>.
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={decline}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            Decline
          </button>
          <button
            onClick={accept}
            className="text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 px-4 py-1.5 rounded-lg transition-colors"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
