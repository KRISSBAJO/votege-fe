"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  Medal,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

import { competitionsApi, votingApi } from "@/lib/api";
import { useCompetitionStream } from "@/hooks/use-competition-stream";
import {
  formatInViewerLocale,
  useBrowserGeo,
} from "@/hooks/use-browser-geo";
import {
  buildCompetitionResultsPath,
  buildContestantCampaignPath,
  getCompetitionMomentLabel,
  getResultsVisibilityCopy,
  getStandingLabel,
} from "@/lib/public-experience";
import { LiveStatusPanel } from "@/components/shared/live-status-panel";
import { SiteHeader } from "@/components/shared/site-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCompactNumber, formatRelativeTime, getInitials } from "@/lib/utils";

function getEntryMeasureLabel(
  totalVotes: number,
  finalScore: string,
  exactVotesVisible: boolean,
  scoreVisible: boolean,
  rank?: number | null,
) {
  if (exactVotesVisible) {
    return `${formatCompactNumber(totalVotes)} votes`;
  }

  if (scoreVisible) {
    const numericScore = Number(finalScore);

    if (Number.isFinite(numericScore) && numericScore > 0) {
      return `Score ${numericScore.toFixed(1)}`;
    }
  }

  return getStandingLabel(rank);
}

export default function CompetitionResultsPage() {
  const params = useParams<{ competitionId: string }>();
  const competitionId = params.competitionId;
  const router = useRouter();
  const geo = useBrowserGeo();

  const [selectedCategoryId, setSelectedCategoryId] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return new URLSearchParams(window.location.search).get("category") ?? "";
  });

  const competitionQuery = useQuery({
    queryKey: ["competitions", "detail", competitionId],
    queryFn: () => competitionsApi.get(competitionId),
  });

  const competition = competitionQuery.data;

  const leaderboardQuery = useQuery({
    queryKey: ["leaderboard", competitionId, "results"],
    queryFn: () => votingApi.leaderboard(competitionId),
    enabled: Boolean(competitionId),
  });

  const announcementsQuery = useQuery({
    queryKey: ["competitions", competitionId, "announcements", "public"],
    queryFn: () => competitionsApi.announcements.list(competitionId),
    enabled: Boolean(competitionId),
  });

  const stream = useCompetitionStream(
    competitionId,
    Boolean(competition?.allowLeaderboard),
  );

  const categoryBoards = useMemo(
    () =>
      (leaderboardQuery.data?.categories ?? []).filter(
        (category) => category.entries.length > 0,
      ),
    [leaderboardQuery.data?.categories],
  );

  const activeCategoryId =
    categoryBoards.find((category) => category.categoryId === selectedCategoryId)?.categoryId ??
    categoryBoards[0]?.categoryId ??
    "";

  const activeBoard =
    categoryBoards.find((category) => category.categoryId === activeCategoryId) ?? null;
  const winner = activeBoard?.entries[0] ?? null;
  const podiumEntries = activeBoard?.entries.slice(0, 3) ?? [];
  const trailingEntries = activeBoard?.entries.slice(3) ?? [];
  const publishedAnnouncement =
    announcementsQuery.data?.items.find((item) => item.isPublished) ??
    announcementsQuery.data?.items[0] ??
    null;

  const categoryWinnerBoards = categoryBoards
    .map((category) => ({
      category,
      winner: category.entries[0] ?? null,
    }))
    .filter((item) => item.winner);

  const rankedContestantCount = categoryBoards.reduce(
    (total, category) => total + category.entries.length,
    0,
  );

  const exactVotesVisible = Boolean(
    competition &&
      competition.resultsVisibility === "FULL_PUBLIC" &&
      competition.showExactVoteCount &&
      !competition.showRankOnly,
  );

  const scoreVisible = Boolean(
    competition &&
      (competition.resultsVisibility === "SCORE_ONLY" ||
        competition.resultsVisibility === "FULL_PUBLIC"),
  );

  const resultsVisibilityCopy = competition
    ? getResultsVisibilityCopy(
        competition.resultsVisibility,
        competition.showRankOnly,
        competition.showExactVoteCount,
      )
    : "";
  const ceremonyTimestamp = competition?.publishedAt || competition?.updatedAt || null;

  const resultsAreHidden = competition?.resultsVisibility === "HIDDEN";

  const selectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    router.replace(buildCompetitionResultsPath(competitionId, categoryId), {
      scroll: false,
    });
  };

  if (competitionQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
        <SiteHeader />
        <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <Panel className="animate-pulse rounded-[34px] bg-white/70">
            <div className="h-6 w-40 rounded-full bg-slate-200" />
            <div className="mt-5 h-14 w-3/4 rounded-3xl bg-slate-200" />
            <div className="mt-4 h-5 w-2/3 rounded-full bg-slate-100" />
          </Panel>
        </main>
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
        <SiteHeader />
        <main className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6 lg:px-8">
          <EmptyState
            title="Competition results are unavailable"
            description="We could not load this competition, so the public results board cannot be rendered yet."
            action={
              <Link href="/competitions">
                <Button>Browse competitions</Button>
              </Link>
            }
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
      <SiteHeader />

      <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <Link
            href={`/competitions/${competitionId}`}
            className="inline-flex items-center gap-2 font-medium text-slate-700 transition hover:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to competition
          </Link>
          <span className="text-slate-300">/</span>
          <span>{competition.title}</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900">Results</span>
        </div>

        <Panel className="mt-6 overflow-hidden rounded-[34px] border border-[#D8D3BF] bg-[#F5F0E3] p-5 shadow-[0_28px_90px_rgba(57,63,44,0.12)] sm:p-6">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_360px]">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge value={competition.status} />
                <span className="rounded-full bg-[#E4DAB6] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5B5A2F]">
                  {competition.status === "COMPLETED"
                    ? "Published results"
                    : "Live standings"}
                </span>
              </div>

              <h1 className="font-display mt-4 max-w-4xl text-[clamp(2.1rem,4vw,3.5rem)] font-bold leading-[0.96] tracking-[-0.06em] text-[#111827]">
                {competition.status === "COMPLETED"
                  ? "Result center and winner boards"
                  : "Live result board and category standings"}
              </h1>
              <p className="mt-3 max-w-3xl text-[15px] leading-7 text-[#4F6278]">
                {competition.status === "COMPLETED"
                  ? "Use this page as the public-facing result destination once rankings are final, auditable, and ready to share."
                  : "This page keeps the current public ranking story in one place so supporters can track movement without jumping between profiles."}
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[20px] border border-[#DCD6C5] bg-white/88 px-4 py-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                    Categories
                  </div>
                  <div className="mt-1.5 text-[1.75rem] font-bold leading-none text-[#162033]">
                    {categoryBoards.length}
                  </div>
                </div>
                <div className="rounded-[20px] border border-[#DCD6C5] bg-white/88 px-4 py-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                    Ranked entries
                  </div>
                  <div className="mt-1.5 text-[1.75rem] font-bold leading-none text-[#162033]">
                    {rankedContestantCount}
                  </div>
                </div>
                <div className="rounded-[20px] border border-[#DCD6C5] bg-white/88 px-4 py-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                    Result policy
                  </div>
                  <div className="mt-1.5 text-sm font-semibold leading-5 text-[#162033]">
                    {competition.resultsVisibility.replaceAll("_", " ")}
                  </div>
                </div>
                <div className="rounded-[20px] border border-[#DCD6C5] bg-white/88 px-4 py-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                    Viewer local time
                  </div>
                  <div className="mt-1.5 text-sm font-semibold leading-5 text-[#162033]">
                    {competition.votingEndAt
                      ? formatInViewerLocale(competition.votingEndAt, geo, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                          timeZoneName: "short",
                        })
                      : geo.timeZone}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link href={`/competitions/${competitionId}`}>
                  <Button variant="secondary" className="px-3.5 py-2 text-[13px]">
                    Open competition
                  </Button>
                </Link>
                {winner ? (
                  <Link
                    href={buildContestantCampaignPath(
                      competitionId,
                      winner.contestantId,
                    )}
                  >
                    <Button className="px-3.5 py-2 text-[13px]">
                      Open winner campaign
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="space-y-4">
              <Panel className="rounded-[28px] bg-white">
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Results context
                </div>
                <div className="mt-3 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                  {winner
                    ? competition.status === "COMPLETED"
                      ? `${winner.contestantName} holds the published spotlight`
                      : `${winner.contestantName} is leading ${activeBoard?.categoryName || "the active category"}`
                    : "Public result storytelling is warming up"}
                </div>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {resultsVisibilityCopy}
                </p>

                {publishedAnnouncement ? (
                  <div className="mt-4 rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                      <Sparkles className="h-4 w-4" />
                      Published note
                    </div>
                    <div className="mt-2 text-base font-semibold text-slate-950">
                      {publishedAnnouncement.title}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      {publishedAnnouncement.body}
                    </p>
                  </div>
                ) : null}
              </Panel>

              <LiveStatusPanel
                stream={stream}
                compact
                title="Result freshness"
                description="The board listens for leaderboard and competition-state updates so viewers can trust when the published picture last moved."
              />
            </div>
          </div>
        </Panel>

        {resultsAreHidden ? (
          <div className="mt-6">
            <EmptyState
              title="Public results are still hidden"
              description="The organizer has not opened public result visibility yet. Supporters can return to the competition page for the current public experience."
              action={
                <Link href={`/competitions/${competitionId}`}>
                  <Button>Return to competition</Button>
                </Link>
              }
            />
          </div>
        ) : null}

        {!resultsAreHidden ? (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {categoryWinnerBoards.map(({ category, winner: categoryWinner }, index) => {
                if (!categoryWinner) {
                  return null;
                }

                return (
                  <Panel
                    key={category.categoryId}
                    className="rounded-[28px] border border-[#D8D3BF] bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                        {category.categoryName}
                      </div>
                      <span className="rounded-full bg-[#F4F2E8] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
                        {index === 0 ? "Spotlight" : "Winner"}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-[18px] bg-[#E8E1C8] text-sm font-semibold text-slate-900">
                        {categoryWinner.profileImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={categoryWinner.profileImageUrl}
                            alt={categoryWinner.contestantName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getInitials(categoryWinner.contestantName)
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                          {categoryWinner.contestantName}
                        </div>
                        <div className="text-sm text-slate-500">
                          {getEntryMeasureLabel(
                            categoryWinner.totalVotes,
                            categoryWinner.finalScore,
                            exactVotesVisible,
                            scoreVisible,
                            categoryWinner.rank,
                          )}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={buildContestantCampaignPath(
                        competitionId,
                        categoryWinner.contestantId,
                      )}
                      className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#4A5A2F] transition hover:text-[#34411E]"
                    >
                      Open winner page
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Panel>
                );
              })}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <Panel className="rounded-[30px]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                      Category result board
                    </div>
                    <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                      {activeBoard?.categoryName || "No ranked category yet"}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {categoryBoards.map((category) => (
                      <button
                        key={category.categoryId}
                        type="button"
                        onClick={() => selectCategory(category.categoryId)}
                        className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                          activeBoard?.categoryId === category.categoryId
                            ? "bg-[#5F673D] text-white shadow-[0_12px_28px_rgba(95,103,61,0.18)]"
                            : "bg-[#F4F2E8] text-[#415067] hover:bg-[#EEF0E6]"
                        }`}
                      >
                        {category.categoryName}
                      </button>
                    ))}
                  </div>
                </div>

                {winner ? (
                  <div className="mt-5 rounded-[24px] border border-[#DCD6C5] bg-[#F8F5EE] p-4 sm:p-5">
                    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_220px] lg:items-center">
                      <div className="flex items-center gap-4">
                        <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[24px] bg-[#E8E1C8] text-xl font-semibold text-slate-900 shadow-[0_18px_42px_rgba(57,63,44,0.12)]">
                          {winner.profileImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={winner.profileImageUrl}
                              alt={winner.contestantName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(winner.contestantName)
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F0E6] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#365227]">
                              <Trophy className="h-3.5 w-3.5" />
                              {competition.status === "COMPLETED"
                                ? "Published winner"
                                : "Current leader"}
                            </span>
                            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                              {activeBoard?.categoryName}
                            </span>
                          </div>
                          <div className="mt-3 text-[clamp(1.7rem,3.4vw,2.6rem)] font-bold leading-[0.95] tracking-[-0.06em] text-slate-950">
                            {winner.contestantName}
                          </div>
                          <div className="mt-2 text-sm text-slate-600">
                            {getEntryMeasureLabel(
                              winner.totalVotes,
                              winner.finalScore,
                              exactVotesVisible,
                              scoreVisible,
                              winner.rank,
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                        {[
                          {
                            label: "Standing",
                            value: winner.rank ? `#${winner.rank}` : "Live",
                          },
                          {
                            label: "Votes",
                            value: exactVotesVisible
                              ? formatCompactNumber(winner.totalVotes)
                              : "Hidden",
                          },
                          {
                            label: "Score",
                            value:
                              scoreVisible && Number(winner.finalScore) > 0
                                ? Number(winner.finalScore).toFixed(1)
                                : "Protected",
                          },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="rounded-[18px] bg-white px-4 py-3"
                          >
                            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                              {item.label}
                            </div>
                            <div className="mt-1.5 text-base font-semibold text-slate-950">
                              {item.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5">
                    <EmptyState
                      title="No ranked contestants yet"
                      description="This category does not have published leaderboard entries yet."
                    />
                  </div>
                )}

                {podiumEntries.length ? (
                  <div className="mt-5 grid gap-3 md:grid-cols-3">
                    {podiumEntries.map((entry, index) => (
                      <div
                        key={entry.contestantId}
                        className="rounded-[22px] border border-[#DCD6C5] bg-white px-4 py-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 rounded-full bg-[#F4F2E8] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-700">
                            <Medal className="h-3.5 w-3.5" />
                            {index === 0
                              ? "1st place"
                              : index === 1
                                ? "2nd place"
                                : "3rd place"}
                          </span>
                          <span className="text-sm font-semibold text-slate-400">
                            {entry.rank ? `#${entry.rank}` : "--"}
                          </span>
                        </div>
                        <div className="mt-4 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                          {entry.contestantName}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {getEntryMeasureLabel(
                            entry.totalVotes,
                            entry.finalScore,
                            exactVotesVisible,
                            scoreVisible,
                            entry.rank,
                          )}
                        </div>
                        <Link
                          href={buildContestantCampaignPath(
                            competitionId,
                            entry.contestantId,
                          )}
                          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#4A5A2F] transition hover:text-[#34411E]"
                        >
                          Open campaign
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : null}

                {trailingEntries.length ? (
                  <div className="mt-5 overflow-hidden rounded-[22px] border border-[#DCD6C5]">
                    <div className="grid grid-cols-[72px_minmax(0,1fr)_120px] bg-[#F8F5EE] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 sm:grid-cols-[80px_minmax(0,1fr)_140px_120px]">
                      <div>Rank</div>
                      <div>Contestant</div>
                      <div className="hidden sm:block">Measure</div>
                      <div className="text-right">Page</div>
                    </div>
                    <div className="divide-y divide-black/6 bg-white">
                      {trailingEntries.map((entry) => (
                        <div
                          key={entry.contestantId}
                          className="grid grid-cols-[72px_minmax(0,1fr)_120px] items-center gap-3 px-4 py-3 sm:grid-cols-[80px_minmax(0,1fr)_140px_120px]"
                        >
                          <div className="text-sm font-semibold text-slate-500">
                            {entry.rank ? `#${entry.rank}` : "--"}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-slate-950">
                              {entry.contestantName}
                            </div>
                            <div className="truncate text-xs text-slate-500">
                              {getStandingLabel(entry.rank)}
                            </div>
                          </div>
                          <div className="hidden text-sm font-medium text-slate-600 sm:block">
                            {getEntryMeasureLabel(
                              entry.totalVotes,
                              entry.finalScore,
                              exactVotesVisible,
                              scoreVisible,
                              entry.rank,
                            )}
                          </div>
                          <div className="text-right">
                            <Link
                              href={buildContestantCampaignPath(
                                competitionId,
                                entry.contestantId,
                              )}
                              className="inline-flex items-center gap-1 text-sm font-semibold text-[#4A5A2F] transition hover:text-[#34411E]"
                            >
                              Open
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </Panel>

              <div className="space-y-4">
                <Panel className="rounded-[28px]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                    Result policy
                  </div>
                  <div className="mt-3 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                    {competition.resultsVisibility.replaceAll("_", " ")} public mode
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {resultsVisibilityCopy}
                  </p>
                </Panel>

                <Panel className="rounded-[28px]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                    Ceremony timing
                  </div>
                  <div className="mt-3 flex items-start gap-3">
                    <div className="rounded-[16px] bg-[#F4F2E8] p-3 text-[#5F673D]">
                      <Clock3 className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-base font-semibold text-slate-950">
                        {ceremonyTimestamp
                          ? `Updated ${formatRelativeTime(ceremonyTimestamp)}`
                          : getCompetitionMomentLabel(competition.status)}
                      </div>
                      <div className="mt-1 text-sm leading-6 text-slate-600">
                        {ceremonyTimestamp
                          ? formatInViewerLocale(ceremonyTimestamp, geo, {
                              month: "long",
                              day: "numeric",
                              year: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                              timeZoneName: "short",
                            })
                          : `Current program timezone: ${competition.timezone}`}
                      </div>
                    </div>
                  </div>
                </Panel>

                <Panel className="rounded-[28px]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                    Public route
                  </div>
                  <div className="mt-3 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                    Share the result destination directly
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    This page is built to work as the clean public result board once the competition moves from live participation into ceremony and recap mode.
                  </p>
                  <Link href={`/competitions/${competitionId}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#4A5A2F] transition hover:text-[#34411E]">
                    Return to competition page
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Panel>
              </div>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
