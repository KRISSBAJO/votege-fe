"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Clock3,
  Globe2,
  LayoutGrid,
  MapPinned,
  RefreshCcw,
  Rows3,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { SiteHeader } from "@/components/shared/site-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  formatInViewerLocale,
  formatTimeZoneLabel,
  useBrowserGeo,
} from "@/hooks/use-browser-geo";
import { competitionsApi } from "@/lib/api";
import type {
  CompetitionStatus,
  CompetitionSummary,
  RegistrationMode,
  ResultsVisibility,
  VotingMode,
} from "@/lib/api/contracts";
import {
  type CompetitionGeoFilter,
  type CompetitionQuickFilter,
  type CompetitionSortOption,
  getCompetitionLanguage,
  getCompetitionTimeZoneRegion,
  getCompetitionWindowLabel,
  getGeoMatchLabels,
  matchesGeoFilter,
  matchesQuickFilter,
  sortCompetitions,
} from "@/lib/competition-directory";
import { cn, formatDate, getInitials } from "@/lib/utils";

const quickFilters: Array<{ value: CompetitionQuickFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "VOTING_OPEN", label: "Voting open" },
  { value: "REGISTRATION_OPEN", label: "Registration open" },
  { value: "JUDGING_OPEN", label: "Judging live" },
  { value: "SCHEDULED", label: "Upcoming" },
  { value: "COMPLETED", label: "Completed" },
];

const sortOptions: Array<{ value: CompetitionSortOption; label: string }> = [
  { value: "BEST_MATCH", label: "Best match" },
  { value: "UPDATED_DESC", label: "Recently updated" },
  { value: "NEWEST", label: "Newest first" },
  { value: "TITLE_ASC", label: "Title A-Z" },
  { value: "VOTING_END_SOON", label: "Voting ending soon" },
  { value: "REGISTRATION_END_SOON", label: "Registration ending soon" },
];

const geoOptions: Array<{ value: CompetitionGeoFilter; label: string }> = [
  { value: "ALL", label: "Global feed" },
  { value: "MY_TIMEZONE_REGION", label: "My timezone region" },
  { value: "MY_LANGUAGE", label: "My language" },
  { value: "MY_CURRENCY", label: "My currency" },
];

const statusOptions: CompetitionStatus[] = [
  "DRAFT",
  "SCHEDULED",
  "REGISTRATION_OPEN",
  "REGISTRATION_CLOSED",
  "VOTING_OPEN",
  "VOTING_PAUSED",
  "VOTING_CLOSED",
  "JUDGING_OPEN",
  "JUDGING_CLOSED",
  "COMPLETED",
  "ARCHIVED",
  "CANCELLED",
];

const registrationModeOptions: RegistrationMode[] = [
  "OPEN_SELF_SERVICE",
  "ADMIN_ONLY",
  "INVITE_ONLY",
  "REVIEW_REQUIRED",
];

const votingModeOptions: VotingMode[] = [
  "FREE_ONLY",
  "PAID_ONLY",
  "FREE_AND_PAID",
  "JUDGES_ONLY",
  "HYBRID",
];

const resultsVisibilityOptions: ResultsVisibility[] = [
  "HIDDEN",
  "RANK_ONLY",
  "SCORE_ONLY",
  "FULL_PUBLIC",
];

function formatEnumLabel(value: string) {
  return value.replaceAll("_", " ");
}

function getCompetitionImageUrl(competition: CompetitionSummary) {
  return competition.bannerImageUrl || competition.thumbnailUrl || null;
}

function getLanguageLabel(locale?: string | null, viewerLocale?: string) {
  if (!locale) {
    return "Default locale";
  }

  try {
    if (typeof Intl !== "undefined" && "DisplayNames" in Intl) {
      const languageCode = locale.split(/[-_]/)[0] || locale;
      const displayNames = new Intl.DisplayNames(
        viewerLocale ? [viewerLocale] : undefined,
        { type: "language" },
      );
      return displayNames.of(languageCode) || locale;
    }
  } catch {}

  return locale;
}

function getLocalWindowCopy(
  competition: CompetitionSummary,
  geo: ReturnType<typeof useBrowserGeo>,
) {
  if (competition.status === "VOTING_OPEN" && competition.votingEndAt) {
    return `Closes ${formatInViewerLocale(competition.votingEndAt, geo, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    })}`;
  }

  if (competition.status === "REGISTRATION_OPEN" && competition.registrationEndAt) {
    return `Closes ${formatInViewerLocale(competition.registrationEndAt, geo, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    })}`;
  }

  if (competition.status === "JUDGING_OPEN" && competition.judgingEndAt) {
    return `Closes ${formatInViewerLocale(competition.judgingEndAt, geo, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    })}`;
  }

  if (competition.status === "SCHEDULED" && competition.votingStartAt) {
    return `Starts ${formatInViewerLocale(competition.votingStartAt, geo, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    })}`;
  }

  return `Updated ${formatDate(competition.updatedAt)}`;
}

function getSearchTarget(competition: CompetitionSummary) {
  return [
    competition.title,
    competition.slug,
    competition.shortDescription,
    competition.currency,
    competition.timezone,
    competition.locale,
    competition.resultsVisibility,
    competition.registrationMode,
    competition.votingMode,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition",
        active
          ? "bg-[#5F673D] text-white shadow-[0_10px_24px_rgba(95,103,61,0.18)]"
          : "bg-[#F2ECDD] text-slate-700 hover:bg-[#E8DFC9]",
      )}
    >
      {children}
    </button>
  );
}

function ActiveFilterPill({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-black/6 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
      {label}
    </span>
  );
}

function ContextPill({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="inline-flex items-center gap-3 rounded-full border border-black/6 bg-white px-3 py-2 text-sm text-slate-600">
      <span className="text-[#5F673D]">{icon}</span>
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        {label}
      </span>
      <span className="font-semibold text-slate-950">{value}</span>
    </div>
  );
}

function CompetitionResult({
  competition,
  geo,
  viewMode,
  featured,
}: {
  competition: CompetitionSummary;
  geo: ReturnType<typeof useBrowserGeo>;
  viewMode: "grid" | "list";
  featured: boolean;
}) {
  const imageUrl = getCompetitionImageUrl(competition);
  const geoMatches = getGeoMatchLabels(competition, geo);
  const localWindowCopy = getLocalWindowCopy(competition, geo);
  const regionLabel = getCompetitionTimeZoneRegion(competition);
  const languageLabel = getLanguageLabel(competition.locale, geo.locale);

  if (viewMode === "list") {
    return (
      <article className="overflow-hidden rounded-[24px] border border-black/6 bg-white shadow-[0_10px_26px_rgba(29,33,20,0.05)]">
        <div className="grid gap-4 p-4 md:grid-cols-[220px_minmax(0,1fr)_auto] md:items-center">
          <div className="relative overflow-hidden rounded-[18px] border border-black/5">
            {imageUrl ? (
              <div className="relative aspect-[1.55/1]">
                <Image
                  src={imageUrl}
                  alt={competition.title}
                  fill
                  sizes="220px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.05),rgba(17,24,39,0.16)_100%)]" />
              </div>
            ) : (
              <div className="flex aspect-[1.55/1] items-end bg-[linear-gradient(135deg,#5E673A_0%,#8B7A4C_100%)] p-4 text-white">
                <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-white/14 text-lg font-semibold">
                  {getInitials(competition.title)}
                </div>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {featured ? (
                <span className="rounded-full bg-[#E8F1E6] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#475533]">
                  Recommended
                </span>
              ) : null}
              <StatusBadge value={competition.status} className="bg-[#F4F0E3] text-slate-900" />
              <span className="rounded-full bg-[#F7F4EC] px-3 py-1 text-[11px] font-semibold text-slate-700">
                {competition.currency} · {regionLabel}
              </span>
              {geoMatches.slice(0, 2).map((label) => (
                <span
                  key={label}
                  className="rounded-full bg-[#E7F0E6] px-3 py-1 text-[11px] font-semibold text-[#355444]"
                >
                  {label}
                </span>
              ))}
            </div>

            <h2 className="font-display mt-3 text-[1.5rem] font-bold leading-[0.98] tracking-[-0.05em] text-slate-950">
              {competition.title}
            </h2>
            <p className="mt-2 line-clamp-2 text-sm leading-7 text-slate-600">
              {competition.shortDescription ||
                "A public competition ready for discovery, registration, and live participation."}
            </p>

            <div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-4">
              <div className="rounded-[16px] bg-[#F8F5EE] px-3 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Window
                </div>
                <div className="mt-1 font-semibold text-slate-900">{localWindowCopy}</div>
              </div>
              <div className="rounded-[16px] bg-[#F8F5EE] px-3 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Registration
                </div>
                <div className="mt-1 font-semibold text-slate-900">
                  {formatEnumLabel(competition.registrationMode)}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F8F5EE] px-3 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Voting
                </div>
                <div className="mt-1 font-semibold text-slate-900">
                  {formatEnumLabel(competition.votingMode)}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F8F5EE] px-3 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Locale
                </div>
                <div className="mt-1 font-semibold text-slate-900">{languageLabel}</div>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-3">
            <Link href={`/competitions/${competition.id}`}>
              <Button className="w-full justify-center md:min-w-[180px]">
                Open competition
              </Button>
            </Link>
            <div className="rounded-[16px] bg-[#F8F5EE] px-3 py-3 text-xs text-slate-500">
              <div className="font-semibold uppercase tracking-[0.16em] text-slate-600">
                Program timezone
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {formatTimeZoneLabel(competition.timezone)}
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[20px] border border-black/6 bg-white p-2.5 shadow-[0_8px_20px_rgba(29,33,20,0.05)]">
      <div className="relative overflow-hidden rounded-[18px] border border-black/5">
        {imageUrl ? (
          <div className="relative aspect-[1.75/1]">
            <Image
              src={imageUrl}
              alt={competition.title}
              fill
              sizes="(min-width: 1536px) 18vw, (min-width: 1280px) 24vw, (min-width: 768px) 40vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.02),rgba(17,24,39,0.08)_34%,rgba(17,24,39,0.82)_100%)]" />
          </div>
        ) : (
          <div className="flex aspect-[1.75/1] items-end bg-[linear-gradient(135deg,#5E673A_0%,#8B7A4C_100%)] p-3 text-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white/14 text-sm font-semibold">
              {getInitials(competition.title)}
            </div>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <div className="flex flex-wrap gap-2">
            {featured ? (
              <span className="rounded-full bg-white/92 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-950">
                Recommended
              </span>
            ) : null}
            <StatusBadge
              value={competition.status}
              className="bg-white/92 text-[10px] text-slate-900"
            />
          </div>
          <span className="rounded-full bg-black/28 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/92 backdrop-blur-sm">
            {competition.currency} · {regionLabel}
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-3">
          <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/72">
            {getCompetitionWindowLabel(competition)}
          </div>
          <h2 className="font-display mt-1.5 line-clamp-2 text-[1.1rem] font-bold leading-[0.98] tracking-[-0.045em] text-white">
            {competition.title}
          </h2>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {geoMatches.slice(0, 2).map((label) => (
          <span
            key={label}
            className="rounded-full bg-[#E7F0E6] px-3 py-1 text-[11px] font-semibold text-[#355444]"
          >
            {label}
          </span>
        ))}
        <span className="rounded-full bg-[#F7F4EC] px-3 py-1 text-[11px] font-semibold text-slate-600">
          {localWindowCopy}
        </span>
      </div>

      <p className="mt-2.5 line-clamp-1 text-[12px] leading-6 text-slate-600">
        {competition.shortDescription ||
          "A public competition ready for discovery, registration, and live participation."}
      </p>

      <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-[16px] bg-[#F8F5EE] p-2.5 text-[11px] text-slate-500">
        <div>
          <div>Registration</div>
          <div className="mt-1 line-clamp-2 font-semibold text-slate-900">
            {formatEnumLabel(competition.registrationMode)}
          </div>
        </div>
        <div>
          <div>Voting</div>
          <div className="mt-1 line-clamp-2 font-semibold text-slate-900">
            {formatEnumLabel(competition.votingMode)}
          </div>
        </div>
        <div className="col-span-2 flex items-center justify-between rounded-[12px] bg-white/70 px-2.5 py-2">
          <div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Locale</div>
            <div className="mt-1 font-semibold text-slate-900">{languageLabel}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Results</div>
            <div className="mt-1 font-semibold text-slate-900">
              {formatEnumLabel(competition.resultsVisibility)}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto pt-2.5">
        <Link href={`/competitions/${competition.id}`}>
          <Button className="w-full justify-center py-2.5">View details</Button>
        </Link>
      </div>
    </article>
  );
}

export default function CompetitionsPage() {
  const geo = useBrowserGeo();

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [quickFilter, setQuickFilter] = useState<CompetitionQuickFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<CompetitionStatus | "ALL">("ALL");
  const [registrationModeFilter, setRegistrationModeFilter] = useState<
    RegistrationMode | "ALL"
  >("ALL");
  const [votingModeFilter, setVotingModeFilter] = useState<VotingMode | "ALL">("ALL");
  const [resultsVisibilityFilter, setResultsVisibilityFilter] = useState<
    ResultsVisibility | "ALL"
  >("ALL");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [languageFilter, setLanguageFilter] = useState("ALL");
  const [geoFilter, setGeoFilter] = useState<CompetitionGeoFilter>("ALL");
  const [sortBy, setSortBy] = useState<CompetitionSortOption>("BEST_MATCH");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [withImagesOnly, setWithImagesOnly] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "public", deferredSearch],
    queryFn: () =>
      competitionsApi.list({
        search: deferredSearch || undefined,
        take: 100,
      }),
  });

  const competitions = competitionsQuery.data?.items ?? [];
  const normalizedSearch = deferredSearch.trim().toLowerCase();
  const currencies = Array.from(new Set(competitions.map((item) => item.currency))).sort();
  const timezoneRegions = Array.from(
    new Set(competitions.map((item) => getCompetitionTimeZoneRegion(item))),
  ).sort();
  const languages = Array.from(
    new Set(
      competitions
        .map((item) => getCompetitionLanguage(item))
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort();

  const filteredCompetitions = competitions.filter((competition) => {
    const matchesSearch = normalizedSearch
      ? getSearchTarget(competition).includes(normalizedSearch)
      : true;
    const matchesStatus =
      statusFilter === "ALL" ? true : competition.status === statusFilter;
    const matchesRegistration =
      registrationModeFilter === "ALL"
        ? true
        : competition.registrationMode === registrationModeFilter;
    const matchesVoting =
      votingModeFilter === "ALL" ? true : competition.votingMode === votingModeFilter;
    const matchesResults =
      resultsVisibilityFilter === "ALL"
        ? true
        : competition.resultsVisibility === resultsVisibilityFilter;
    const matchesCurrency =
      currencyFilter === "ALL" ? true : competition.currency === currencyFilter;
    const matchesRegion =
      regionFilter === "ALL"
        ? true
        : getCompetitionTimeZoneRegion(competition) === regionFilter;
    const matchesLanguage =
      languageFilter === "ALL"
        ? true
        : getCompetitionLanguage(competition) === languageFilter;
    const matchesImage = withImagesOnly ? Boolean(getCompetitionImageUrl(competition)) : true;

    return (
      matchesSearch &&
      matchesQuickFilter(competition, quickFilter) &&
      matchesStatus &&
      matchesRegistration &&
      matchesVoting &&
      matchesResults &&
      matchesCurrency &&
      matchesRegion &&
      matchesLanguage &&
      matchesImage &&
      matchesGeoFilter(competition, geo, geoFilter)
    );
  });

  const sortedCompetitions = sortCompetitions(filteredCompetitions, sortBy, geo);
  const liveNowCount = competitions.filter((competition) =>
    ["REGISTRATION_OPEN", "VOTING_OPEN", "JUDGING_OPEN"].includes(competition.status),
  ).length;

  const activeFilterLabels = [
    deferredSearch ? `Search: ${deferredSearch}` : null,
    quickFilter !== "ALL" ? quickFilters.find((item) => item.value === quickFilter)?.label : null,
    statusFilter !== "ALL" ? formatEnumLabel(statusFilter) : null,
    registrationModeFilter !== "ALL" ? formatEnumLabel(registrationModeFilter) : null,
    votingModeFilter !== "ALL" ? formatEnumLabel(votingModeFilter) : null,
    resultsVisibilityFilter !== "ALL" ? formatEnumLabel(resultsVisibilityFilter) : null,
    currencyFilter !== "ALL" ? currencyFilter : null,
    regionFilter !== "ALL" ? regionFilter : null,
    languageFilter !== "ALL" ? getLanguageLabel(languageFilter, geo.locale) : null,
    geoFilter !== "ALL" ? geoOptions.find((item) => item.value === geoFilter)?.label : null,
    withImagesOnly ? "With cover image" : null,
  ].filter(Boolean) as string[];

  const clearFilters = () => {
    setSearch("");
    setQuickFilter("ALL");
    setStatusFilter("ALL");
    setRegistrationModeFilter("ALL");
    setVotingModeFilter("ALL");
    setResultsVisibilityFilter("ALL");
    setCurrencyFilter("ALL");
    setRegionFilter("ALL");
    setLanguageFilter("ALL");
    setGeoFilter("ALL");
    setSortBy("BEST_MATCH");
    setWithImagesOnly(false);
  };

  const queryErrorMessage =
    competitionsQuery.error instanceof Error
      ? competitionsQuery.error.message
      : "The competition feed could not be loaded right now.";

  return (
    <div className="min-h-screen bg-[#F3F0E7]">
      <SiteHeader />

      <main className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="rounded-[28px] border border-black/6 bg-white/82 px-5 py-5 shadow-[0_12px_30px_rgba(29,33,20,0.05)] sm:px-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                Public competition directory
              </div>
              <h1 className="font-display mt-2 text-[clamp(1.9rem,3.3vw,3rem)] font-bold leading-[0.95] tracking-[-0.06em] text-slate-950">
                Discover competitions
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
                Search, filter, and browse competitions with local time, region,
                language, and currency context built in.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto] xl:min-w-[760px]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search competitions, modes, locale, currency..."
                  className="pl-11"
                />
              </div>

              <Select
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as CompetitionSortOption)
                }
              >
                {sortOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition",
                    viewMode === "grid"
                      ? "bg-[#5F673D] text-white"
                      : "bg-[#F2ECDD] text-slate-700 hover:bg-[#E8DFC9]",
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition",
                    viewMode === "list"
                      ? "bg-[#5F673D] text-white"
                      : "bg-[#F2ECDD] text-slate-700 hover:bg-[#E8DFC9]",
                  )}
                >
                  <Rows3 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <ContextPill
              icon={<MapPinned className="h-3.5 w-3.5" />}
              label="Region"
              value={geo.regionDisplayName || geo.region || "Global"}
            />
            <ContextPill
              icon={<Clock3 className="h-3.5 w-3.5" />}
              label="Timezone"
              value={geo.timeZone}
            />
            <ContextPill
              icon={<Globe2 className="h-3.5 w-3.5" />}
              label="Locale"
              value={geo.locale}
            />
            <ContextPill
              icon={<Globe2 className="h-3.5 w-3.5" />}
              label="Currency"
              value={geo.guessedCurrency || "Global"}
            />
          </div>
        </section>

        <section className="mt-4 rounded-[26px] border border-black/6 bg-white/82 px-5 py-4 shadow-[0_10px_26px_rgba(29,33,20,0.05)] sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {quickFilters.map((item) => (
                <FilterChip
                  key={item.value}
                  active={quickFilter === item.value}
                  onClick={() => setQuickFilter(item.value)}
                >
                  {item.label}
                </FilterChip>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setWithImagesOnly((current) => !current)}
                className={cn(
                  "rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition",
                  withImagesOnly
                    ? "bg-[#5F673D] text-white"
                    : "bg-[#F2ECDD] text-slate-700 hover:bg-[#E8DFC9]",
                )}
              >
                Cover images only
              </button>
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((current) => !current)}
                className="inline-flex items-center gap-2 rounded-full bg-[#F2ECDD] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-700 transition hover:bg-[#E8DFC9]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {showAdvancedFilters ? "Hide filters" : "More filters"}
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-2 rounded-full bg-[#F2ECDD] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-700 transition hover:bg-[#E8DFC9]"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {showAdvancedFilters ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as CompetitionStatus | "ALL")
                }
              >
                <option value="ALL">All statuses</option>
                {statusOptions.map((value) => (
                  <option key={value} value={value}>
                    {formatEnumLabel(value)}
                  </option>
                ))}
              </Select>

              <Select
                value={registrationModeFilter}
                onChange={(event) =>
                  setRegistrationModeFilter(
                    event.target.value as RegistrationMode | "ALL",
                  )
                }
              >
                <option value="ALL">All registration modes</option>
                {registrationModeOptions.map((value) => (
                  <option key={value} value={value}>
                    {formatEnumLabel(value)}
                  </option>
                ))}
              </Select>

              <Select
                value={votingModeFilter}
                onChange={(event) =>
                  setVotingModeFilter(event.target.value as VotingMode | "ALL")
                }
              >
                <option value="ALL">All voting modes</option>
                {votingModeOptions.map((value) => (
                  <option key={value} value={value}>
                    {formatEnumLabel(value)}
                  </option>
                ))}
              </Select>

              <Select
                value={resultsVisibilityFilter}
                onChange={(event) =>
                  setResultsVisibilityFilter(
                    event.target.value as ResultsVisibility | "ALL",
                  )
                }
              >
                <option value="ALL">All result modes</option>
                {resultsVisibilityOptions.map((value) => (
                  <option key={value} value={value}>
                    {formatEnumLabel(value)}
                  </option>
                ))}
              </Select>

              <Select
                value={currencyFilter}
                onChange={(event) => setCurrencyFilter(event.target.value)}
              >
                <option value="ALL">All currencies</option>
                {currencies.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>

              <Select
                value={regionFilter}
                onChange={(event) => setRegionFilter(event.target.value)}
              >
                <option value="ALL">All timezone regions</option>
                {timezoneRegions.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>

              <Select
                value={languageFilter}
                onChange={(event) => setLanguageFilter(event.target.value)}
              >
                <option value="ALL">All languages</option>
                {languages.map((value) => (
                  <option key={value} value={value}>
                    {getLanguageLabel(value, geo.locale)}
                  </option>
                ))}
              </Select>

              <Select
                value={geoFilter}
                onChange={(event) =>
                  setGeoFilter(event.target.value as CompetitionGeoFilter)
                }
              >
                {geoOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          {activeFilterLabels.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {activeFilterLabels.map((label) => (
                <ActiveFilterPill key={label} label={label} />
              ))}
            </div>
          ) : null}
        </section>

        <section className="mt-4 rounded-[26px] border border-black/6 bg-white/82 px-5 py-4 shadow-[0_10px_26px_rgba(29,33,20,0.05)] sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                Results
              </div>
              <h2 className="mt-1 text-[1.7rem] font-bold tracking-[-0.05em] text-slate-950">
                {competitionsQuery.isError
                  ? "Competition feed unavailable"
                  : `${sortedCompetitions.length} competitions`}
              </h2>
              <p className="mt-1 text-sm leading-7 text-slate-600">
                {competitionsQuery.isError
                  ? "The page can’t reach the backend right now, so it cannot load competitions."
                  : `${liveNowCount} live now across ${competitions.length} total results. Times are shown in ${geo.timeZone}.`}
              </p>
            </div>

            {!competitionsQuery.isError ? (
              <div className="flex flex-wrap gap-2">
                <ActiveFilterPill label={`${competitions.length} loaded`} />
                <ActiveFilterPill label={`${liveNowCount} live`} />
                <ActiveFilterPill label={`${currencies.length} currencies`} />
                <ActiveFilterPill label={`${timezoneRegions.length} regions`} />
              </div>
            ) : null}
          </div>
        </section>

        <section className="mt-4">
          {competitionsQuery.isLoading ? (
            <div
              className={cn(
                "grid gap-4",
                viewMode === "grid" ? "md:grid-cols-2 xl:grid-cols-4" : "grid-cols-1",
              )}
            >
              {Array.from({ length: viewMode === "grid" ? 6 : 4 }).map((_, index) => (
                <Panel
                  key={index}
                  className="animate-pulse space-y-4 rounded-[24px] border-black/5 bg-white"
                >
                  <div className="h-40 rounded-[18px] bg-slate-200" />
                  <div className="h-5 w-28 rounded-full bg-slate-200" />
                  <div className="h-10 w-3/4 rounded-2xl bg-slate-200" />
                  <div className="space-y-2">
                    <div className="h-4 rounded-full bg-slate-100" />
                    <div className="h-4 w-5/6 rounded-full bg-slate-100" />
                  </div>
                </Panel>
              ))}
            </div>
          ) : null}

          {competitionsQuery.isError ? (
            <EmptyState
              title="Backend unavailable"
              description={`${queryErrorMessage} Start the backend on port 5030 or 5040, then refresh this page.`}
              action={
                <Button onClick={() => competitionsQuery.refetch()}>
                  Try again
                </Button>
              }
            />
          ) : null}

          {!competitionsQuery.isLoading &&
          !competitionsQuery.isError &&
          competitions.length === 0 ? (
            <EmptyState
              title="No competitions published yet"
              description="The directory is connected, but there are no public competitions available right now."
            />
          ) : null}

          {!competitionsQuery.isLoading &&
          !competitionsQuery.isError &&
          competitions.length > 0 &&
          sortedCompetitions.length === 0 ? (
            <EmptyState
              title="No competitions match these filters"
              description="Broaden the current filters or reset the discovery controls to return to the full public feed."
              action={<Button onClick={clearFilters}>Clear filters</Button>}
            />
          ) : null}

          {!competitionsQuery.isLoading &&
          !competitionsQuery.isError &&
          sortedCompetitions.length > 0 ? (
            <div
              className={cn(
                "grid gap-4",
                viewMode === "grid" ? "md:grid-cols-2 xl:grid-cols-4" : "grid-cols-1",
              )}
            >
              {sortedCompetitions.map((competition, index) => (
                <CompetitionResult
                  key={competition.id}
                  competition={competition}
                  geo={geo}
                  viewMode={viewMode}
                  featured={sortBy === "BEST_MATCH" && index === 0}
                />
              ))}
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
