"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

/** Same key the legacy Header uses, so both toggles stay in sync. */
export const THEME_STORAGE_KEY = "novapivots:dark-mode";

export type Theme = "light" | "dark";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const getSnapshot = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");
const getServerSnapshot = (): Theme => "light";

/**
 * Class-based theme: reads/writes `dark` on <html> and persists the choice.
 * The class is the single source of truth, so any toggle anywhere is reflected.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    try {
      if (localStorage.getItem(THEME_STORAGE_KEY) === "true") document.documentElement.classList.add("dark");
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setTheme = useCallback((next: Theme) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, String(next === "dark"));
    } catch {
      /* storage unavailable */
    }
  }, []);

  const toggleTheme = useCallback(() => setTheme(getSnapshot() === "dark" ? "light" : "dark"), [setTheme]);

  return { theme, setTheme, toggleTheme };
}
