"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { platformApi } from "@/lib/api";
import {
  DEFAULT_SITE_THEME,
  getSiteThemePreset,
  SITE_THEME_PRESETS,
  type SiteThemeId,
} from "@/lib/site-theme";

type SiteThemeContextValue = {
  theme: SiteThemeId;
  setTheme: (theme: SiteThemeId) => void;
};

const SiteThemeContext = createContext<SiteThemeContextValue | null>(null);

type SiteThemeProviderProps = {
  children: React.ReactNode;
};

export function SiteThemeProvider({ children }: SiteThemeProviderProps) {
  const [theme, setThemeState] = useState<SiteThemeId>(DEFAULT_SITE_THEME);

  useEffect(() => {
    let cancelled = false;

    platformApi
      .getTheme()
      .then((setting) => {
        if (!cancelled) {
          setThemeState(setting.siteTheme);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.siteTheme = theme;
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: setThemeState,
    }),
    [theme],
  );

  return (
    <SiteThemeContext.Provider value={value}>
      {children}
    </SiteThemeContext.Provider>
  );
}

export function useSiteTheme() {
  const context = useContext(SiteThemeContext);

  if (!context) {
    throw new Error("useSiteTheme must be used inside SiteThemeProvider.");
  }

  return {
    ...context,
    preset: getSiteThemePreset(context.theme),
    presets: SITE_THEME_PRESETS,
  };
}
