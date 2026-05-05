"use client";

import { useSyncExternalStore } from "react";

export type BrowserGeoContext = {
  isDetected: boolean;
  locale: string;
  language: string;
  languageDisplayName: string;
  region: string | null;
  regionDisplayName: string | null;
  timeZone: string;
  timeZoneRegion: string;
  guessedCurrency: string | null;
};

const DEFAULT_GEO_CONTEXT: BrowserGeoContext = {
  isDetected: false,
  locale: "en-US",
  language: "en",
  languageDisplayName: "English",
  region: null,
  regionDisplayName: null,
  timeZone: "UTC",
  timeZoneRegion: "UTC",
  guessedCurrency: null,
};

let cachedBrowserGeoSnapshot: BrowserGeoContext | null = null;
let cachedBrowserGeoSignature: string | null = null;

const REGION_TO_CURRENCY: Record<string, string> = {
  AU: "AUD",
  CA: "CAD",
  EU: "EUR",
  FR: "EUR",
  DE: "EUR",
  ES: "EUR",
  GH: "GHS",
  GB: "GBP",
  IE: "EUR",
  IN: "INR",
  KE: "KES",
  NG: "NGN",
  NL: "EUR",
  NZ: "NZD",
  PH: "PHP",
  RW: "RWF",
  SA: "SAR",
  SG: "SGD",
  TZ: "TZS",
  UG: "UGX",
  US: "USD",
  ZA: "ZAR",
};

function getTimeZoneRegion(timeZone?: string | null) {
  if (!timeZone) {
    return "UTC";
  }

  return timeZone.split("/")[0]?.replaceAll("_", " ") || "UTC";
}

function parseLocaleRegion(locale: string) {
  try {
    if (typeof Intl !== "undefined" && "Locale" in Intl) {
      const intlLocale = new Intl.Locale(locale);
      return intlLocale.region ?? null;
    }
  } catch {}

  const match = locale.match(/[-_]([A-Za-z]{2}|\d{3})$/);
  return match?.[1]?.toUpperCase() ?? null;
}

function getDisplayName(
  type: "language" | "region",
  code: string | null,
  locale: string,
) {
  if (!code || typeof Intl === "undefined" || !("DisplayNames" in Intl)) {
    return code;
  }

  try {
    const displayNames = new Intl.DisplayNames([locale], { type });
    return displayNames.of(code) ?? code;
  } catch {
    return code;
  }
}

function getBrowserGeoSnapshot(): BrowserGeoContext {
  if (typeof window === "undefined") {
    return DEFAULT_GEO_CONTEXT;
  }

  const locale =
    window.navigator.languages?.[0] ||
    window.navigator.language ||
    DEFAULT_GEO_CONTEXT.locale;
  const language = locale.split(/[-_]/)[0]?.toLowerCase() || "en";
  const region = parseLocaleRegion(locale);
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_GEO_CONTEXT.timeZone;

  const snapshot: BrowserGeoContext = {
    isDetected: true,
    locale,
    language,
    languageDisplayName: getDisplayName("language", language, locale) || language,
    region,
    regionDisplayName: getDisplayName("region", region, locale),
    timeZone,
    timeZoneRegion: getTimeZoneRegion(timeZone),
    guessedCurrency: region ? REGION_TO_CURRENCY[region] ?? null : null,
  };

  const signature = [
    snapshot.locale,
    snapshot.language,
    snapshot.languageDisplayName,
    snapshot.region,
    snapshot.regionDisplayName,
    snapshot.timeZone,
    snapshot.timeZoneRegion,
    snapshot.guessedCurrency,
  ].join("|");

  if (cachedBrowserGeoSignature === signature && cachedBrowserGeoSnapshot) {
    return cachedBrowserGeoSnapshot;
  }

  cachedBrowserGeoSignature = signature;
  cachedBrowserGeoSnapshot = snapshot;

  return snapshot;
}

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  window.addEventListener("languagechange", onStoreChange);
  window.addEventListener("focus", onStoreChange);

  return () => {
    window.removeEventListener("languagechange", onStoreChange);
    window.removeEventListener("focus", onStoreChange);
  };
}

export function useBrowserGeo() {
  return useSyncExternalStore(
    subscribe,
    getBrowserGeoSnapshot,
    () => DEFAULT_GEO_CONTEXT,
  );
}

export function formatInViewerLocale(
  value: string | Date | null | undefined,
  geo: Pick<BrowserGeoContext, "locale" | "timeZone">,
  options?: Intl.DateTimeFormatOptions,
) {
  if (!value) {
    return "Not set";
  }

  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat(geo.locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: geo.timeZone,
    ...options,
  }).format(date);
}

export function formatTimeZoneLabel(timeZone?: string | null) {
  if (!timeZone) {
    return "UTC";
  }

  return timeZone.replaceAll("_", " ");
}

export function getTimeZoneRegionLabel(timeZone?: string | null) {
  return getTimeZoneRegion(timeZone);
}
