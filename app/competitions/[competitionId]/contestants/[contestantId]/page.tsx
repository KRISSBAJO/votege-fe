"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  Copy,
  CreditCard,
  ExternalLink,
  Gift,
  Globe,
  MapPin,
  Play,
  Send,
  Share2,
  Sparkles,
  Trophy,
} from "lucide-react";

import {
  competitionsApi,
  contestantsApi,
  paymentsApi,
  votingApi,
} from "@/lib/api";
import { useOptionalSession } from "@/hooks/use-auth";
import { formatInViewerLocale, useBrowserGeo } from "@/hooks/use-browser-geo";
import { useCompetitionStream } from "@/hooks/use-competition-stream";
import { useStatusToast } from "@/hooks/use-status-toast";
import {
  buildCompetitionResultsPath,
  buildContestantCampaignPath,
  buildMerchandisedPackages,
  getCompetitionMomentLabel,
  getResultsVisibilityCopy,
  getStandingLabel,
} from "@/lib/public-experience";
import { LiveStatusPanel } from "@/components/shared/live-status-panel";
import { SiteHeader } from "@/components/shared/site-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  formatCompactNumber,
  formatCurrency,
  formatRelativeTime,
  getInitials,
} from "@/lib/utils";

function getSocialLabel(platform: string) {
  return platform
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

export default function ContestantCampaignPage() {
  const params = useParams<{ competitionId: string; contestantId: string }>();
  const competitionId = params.competitionId;
  const contestantId = params.contestantId;
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useOptionalSession();
  const geo = useBrowserGeo();

  const [freeVoteEmail, setFreeVoteEmail] = useState("");
  const [freeVotePhone, setFreeVotePhone] = useState("");
  const [paidVoteQuantity, setPaidVoteQuantity] = useState(5);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeShareCode] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return new URLSearchParams(window.location.search).get("share") ?? "";
  });

  useStatusToast(statusMessage);

  const competitionQuery = useQuery({
    queryKey: ["competitions", "detail", competitionId],
    queryFn: () => competitionsApi.get(competitionId),
  });

  const contestantQuery = useQuery({
    queryKey: ["contestants", "detail", contestantId],
    queryFn: () => contestantsApi.get(contestantId),
  });

  const competition = competitionQuery.data;
  const contestant = contestantQuery.data;
  const effectiveShareCode = activeShareCode || contestant?.shareCode || undefined;

  const stream = useCompetitionStream(
    competitionId,
    Boolean(competition?.allowLeaderboard),
  );

  const leaderboardQuery = useQuery({
    queryKey: ["leaderboard", competitionId, contestant?.categoryId || "all"],
    queryFn: () =>
      votingApi.leaderboard(competitionId, {
        categoryId: contestant?.categoryId || undefined,
      }),
    enabled: Boolean(competition?.allowLeaderboard && contestant?.categoryId),
  });

  const packagesQuery = useQuery({
    queryKey: ["packages", competitionId, contestant?.categoryId || "all"],
    queryFn: () =>
      paymentsApi.listPackages(competitionId, {
        categoryId: contestant?.categoryId || undefined,
        take: 20,
      }),
    enabled: Boolean(competition?.enablePaidVoting),
  });

  const walletsQuery = useQuery({
    queryKey: ["wallets", competitionId],
    queryFn: () => paymentsApi.wallets(competitionId),
    enabled: session.isAuthenticated,
  });

  const competitionWallet = useMemo(() => {
    return (
      walletsQuery.data?.items.find((wallet) => wallet.competitionId === competitionId) ??
      walletsQuery.data?.items[0] ??
      null
    );
  }, [competitionId, walletsQuery.data?.items]);

  const merchandisedPackages = useMemo(
    () => buildMerchandisedPackages(packagesQuery.data?.items ?? []),
    [packagesQuery.data?.items],
  );
  const featuredPackage = merchandisedPackages[0] ?? null;

  const leaderboardCategory = useMemo(() => {
    if (!contestant) {
      return null;
    }

    return (
      leaderboardQuery.data?.categories.find(
        (category) => category.categoryId === contestant.categoryId,
      ) ?? null
    );
  }, [contestant, leaderboardQuery.data?.categories]);

  const leaderboardEntry = useMemo(() => {
    if (!leaderboardCategory) {
      return null;
    }

    return (
      leaderboardCategory.entries.find((entry) => entry.contestantId === contestantId) ??
      null
    );
  }, [contestantId, leaderboardCategory]);

  const leadingEntry = leaderboardCategory?.entries[0] ?? null;
  const displayVotes = leaderboardEntry?.totalVotes ?? contestant?.totalVotesCached ?? 0;
  const displayRank = leaderboardEntry?.rank ?? contestant?.rankCached ?? null;
  const voteGapToLeader =
    leadingEntry &&
    leaderboardEntry &&
    leadingEntry.contestantId !== leaderboardEntry.contestantId
      ? Math.max(leadingEntry.totalVotes - leaderboardEntry.totalVotes, 0)
      : 0;

  const nearbyEntries = (() => {
    if (!leaderboardCategory?.entries.length) {
      return [];
    }

    const currentIndex = leaderboardCategory.entries.findIndex(
      (entry) => entry.contestantId === contestantId,
    );

    if (currentIndex === -1) {
      return leaderboardCategory.entries.slice(0, 4);
    }

    const start = Math.max(currentIndex - 1, 0);
    const end = Math.min(currentIndex + 3, leaderboardCategory.entries.length);
    return leaderboardCategory.entries.slice(start, end);
  })();

  const campaignPath = buildContestantCampaignPath(
    competitionId,
    contestantId,
    effectiveShareCode,
  );
  const competitionPath = useMemo(() => {
    const params = new URLSearchParams();

    if (contestantId) {
      params.set("contestant", contestantId);
    }

    if (effectiveShareCode) {
      params.set("share", effectiveShareCode);
    }

    const query = params.toString();

    return `/competitions/${competitionId}${query ? `?${query}` : ""}`;
  }, [competitionId, contestantId, effectiveShareCode]);

  const requiresFreeVoteIdentity =
    !session.isAuthenticated && Boolean(competition?.requireFreeVoteVerification);
  const hasFreeVoteEmail =
    freeVoteEmail.trim().length > 3 && freeVoteEmail.includes("@");
  const canSubmitFreeVote =
    Boolean(contestant) && (!requiresFreeVoteIdentity || hasFreeVoteEmail);
  const canSubmitPaidVote =
    Boolean(contestant) &&
    session.isAuthenticated &&
    paidVoteQuantity > 0 &&
    (competitionWallet?.balance ?? 0) >= paidVoteQuantity;
  const paidPackageStatusMessage = !competition
    ? null
    : !competition.enablePaidVoting
      ? "Paid vote packages are not enabled for this competition."
      : competition.status !== "VOTING_OPEN"
        ? "Paid vote checkout is only available while voting is active."
        : null;
  const canBuyPackages = !paidPackageStatusMessage;

  const freeVoteMutation = useMutation({
    mutationFn: votingApi.castFreeVote,
    onSuccess(result) {
      setStatusMessage(
        result.verificationRequired
          ? "Free vote recorded and queued for verification."
          : "Free vote recorded successfully.",
      );
      void queryClient.invalidateQueries({ queryKey: ["leaderboard", competitionId] });
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "detail", contestantId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["contestants", competitionId, "public"],
      });
    },
    onError(error) {
      setStatusMessage(error instanceof Error ? error.message : "Free vote failed.");
    },
  });

  const paidVoteMutation = useMutation({
    mutationFn: votingApi.castPaidVote,
    onSuccess(result) {
      setStatusMessage(
        `Paid vote recorded. Wallet balance is now ${result.walletBalanceAfter ?? "--"}.`,
      );
      void queryClient.invalidateQueries({ queryKey: ["wallets", competitionId] });
      void queryClient.invalidateQueries({ queryKey: ["leaderboard", competitionId] });
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "detail", contestantId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["contestants", competitionId, "public"],
      });
    },
    onError(error) {
      setStatusMessage(error instanceof Error ? error.message : "Paid vote failed.");
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: paymentsApi.checkout,
    onSuccess(result) {
      window.location.href = result.checkoutUrl;
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not start checkout for this package.",
      );
    },
  });

  const submitFreeVote = () => {
    if (!contestant) {
      return;
    }

    setStatusMessage(null);
    freeVoteMutation.mutate({
      competitionId,
      categoryId: contestant.categoryId,
      contestantId: contestant.id,
      voterEmail: session.user?.email || freeVoteEmail || undefined,
      voterPhone: freeVotePhone || undefined,
      shareCode: effectiveShareCode,
    });
  };

  const submitPaidVote = () => {
    if (!contestant) {
      return;
    }

    if (!session.isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(campaignPath)}`);
      return;
    }

    setStatusMessage(null);
    paidVoteMutation.mutate({
      competitionId,
      categoryId: contestant.categoryId,
      contestantId: contestant.id,
      quantity: paidVoteQuantity,
      shareCode: effectiveShareCode,
    });
  };

  const buyPackage = (votePackageId: string) => {
    if (paidPackageStatusMessage) {
      setStatusMessage(paidPackageStatusMessage);
      return;
    }

    if (!session.isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(campaignPath)}`);
      return;
    }

    const successUrl = `${window.location.origin}/payments/success?competitionId=${competitionId}`;
    const cancelUrl = `${window.location.origin}/payments/cancel?competitionId=${competitionId}`;

    setStatusMessage(null);
    checkoutMutation.mutate({
      competitionId,
      votePackageId,
      provider: geo.region === "NG" || geo.guessedCurrency === "NGN" ? "PAYSTACK" : "STRIPE",
      countryCode: geo.region || undefined,
      quantity: 1,
      successUrl,
      cancelUrl,
    });
  };

  const scrollToSupportPanel = () => {
    document.getElementById("support-panel")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const copyCampaignLink = async () => {
    try {
      await navigator.clipboard.writeText(
        new URL(campaignPath, window.location.origin).toString(),
      );
      setStatusMessage("Campaign link copied.");
    } catch {
      setStatusMessage("Could not copy the campaign link.");
    }
  };

  const shareCampaign = async () => {
    if (!contestant || !competition) {
      return;
    }

    const shareUrl = new URL(campaignPath, window.location.origin).toString();

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${contestant.displayName} on ${competition.title}`,
          text: `Support ${contestant.displayName} in ${competition.title}.`,
          url: shareUrl,
        });
        setStatusMessage("Share sheet opened.");
        return;
      } catch {
        // Fall back to clipboard below if the share sheet is canceled.
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMessage("Campaign link copied.");
    } catch {
      setStatusMessage("Could not share the campaign link from this browser.");
    }
  };

  const routeToAsset = (source?: string | null) => {
    if (!source) {
      return null;
    }

    if (source.startsWith("http") || source.startsWith("data:")) {
      return source;
    }

    return null;
  };

  const resultsCopy = competition
    ? getResultsVisibilityCopy(
        competition.resultsVisibility,
        competition.showRankOnly,
        competition.showExactVoteCount,
      )
    : "";

  const resultStory = useMemo(() => {
    if (!competition || !contestant) {
      return {
        eyebrow: "Campaign momentum",
        title: "Supporters can help push this contestant higher.",
        body: "Use the campaign link, share code, and vote controls to move the public result in real time.",
      };
    }

    if (competition.status === "COMPLETED" && displayRank === 1) {
      return {
        eyebrow: "Winner spotlight",
        title: `${contestant.displayName} finished on top.`,
        body: "This page can double as the result reveal page for the winner once voting and judging are complete.",
      };
    }

    if (displayRank === 1) {
      return {
        eyebrow: "Front-runner",
        title: `${contestant.displayName} is currently leading this category.`,
        body: "Supporters landing here are looking at the strongest public performer right now.",
      };
    }

    if (voteGapToLeader > 0 && competition.showExactVoteCount && !competition.showRankOnly) {
      return {
        eyebrow: "Race context",
        title: `${formatCompactNumber(voteGapToLeader)} votes separate this campaign from the lead.`,
        body: "That gap gives supporters a concrete target to chase with packages, wallet votes, and referral traffic.",
      };
    }

    return {
      eyebrow: "Campaign momentum",
      title: `${contestant.displayName} is building support in ${contestant.categoryName || "this category"}.`,
      body: "Use this page as the clean campaign destination when contestants share their own audience links.",
    };
  }, [
    competition,
    contestant,
    displayRank,
    voteGapToLeader,
  ]);

  if (competitionQuery.isLoading || contestantQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
        <SiteHeader />
        <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <Panel className="rounded-[34px]">
            <div className="text-sm text-slate-500">Loading campaign page...</div>
          </Panel>
        </main>
      </div>
    );
  }

  if (
    !competition ||
    !contestant ||
    contestant.competitionId !== competitionId ||
    contestant.status !== "APPROVED"
  ) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
        <SiteHeader />
        <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <Panel className="rounded-[34px]">
            <EmptyState
              title="This campaign page is not available"
              description="The contestant could not be loaded publicly for this competition. Return to the competition directory to keep browsing."
              action={
                <Link
                  href={`/competitions/${competitionId}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#5F673D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_14px_32px_rgba(95,103,61,0.22)] transition hover:bg-[#525A35]"
                >
                  Back to competition
                </Link>
              }
            />
          </Panel>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
      <SiteHeader />

      <main
        className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
        data-testid="contestant-campaign-page"
      >
        <div className="mb-5 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <Link
            href={competitionPath}
            className="inline-flex items-center gap-2 rounded-full bg-white/88 px-4 py-2 font-semibold text-slate-700 shadow-[0_10px_28px_rgba(29,33,20,0.06)] transition hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to competition
          </Link>
          <span>{competition.title}</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900">{contestant.displayName}</span>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_360px]">
          <Panel className="relative overflow-hidden rounded-[34px] bg-[linear-gradient(135deg,rgba(95,103,61,0.96),rgba(184,140,42,0.92))] text-white">
            {contestant.coverImageUrl || competition.bannerImageUrl ? (
              <>
                <Image
                  src={contestant.coverImageUrl || competition.bannerImageUrl || ""}
                  alt={contestant.displayName}
                  fill
                  priority
                  sizes="(min-width: 1280px) 74vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(20,25,33,0.26),rgba(20,25,33,0.18)_32%,rgba(20,25,33,0.84)_100%)]" />
              </>
            ) : null}

            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge value={competition.status} className="bg-white/16 text-white" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/72">
                    {getCompetitionMomentLabel(competition.status)} ·{" "}
                    {contestant.categoryName || "Campaign"}
                  </span>
                </div>

                <div className="mt-7 flex items-start gap-4">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[24px] border border-white/16 bg-white/14 text-2xl font-bold text-white shadow-[0_18px_46px_rgba(0,0,0,0.16)]">
                    {contestant.profileImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={contestant.profileImageUrl}
                        alt={contestant.displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(contestant.displayName)
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/68">
                      Contestant campaign
                    </div>
                    <h1 className="font-display mt-2 text-[clamp(2.75rem,5.2vw,4.8rem)] font-bold leading-[0.92] tracking-[-0.08em]">
                      {contestant.displayName}
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-8 text-white/82">
                      {contestant.bio ||
                        `${contestant.displayName} is actively campaigning inside ${competition.title}. Use this page as the clean supporter destination for sharing, referrals, and live vote conversion.`}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2 text-sm text-white/84">
                  <span className="rounded-full bg-white/12 px-4 py-2">
                    {contestant.categoryName || "Open category"}
                  </span>
                  {contestant.location ? (
                    <span className="rounded-full bg-white/12 px-4 py-2">
                      {contestant.location}
                    </span>
                  ) : null}
                  {contestant.schoolName ? (
                    <span className="rounded-full bg-white/12 px-4 py-2">
                      {contestant.schoolName}
                    </span>
                  ) : null}
                  {contestant.shareCode ? (
                    <span className="rounded-full bg-white/12 px-4 py-2">
                      Share code {contestant.shareCode}
                    </span>
                  ) : null}
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={scrollToSupportPanel}>
                    Support now
                  </Button>
                  <Button variant="secondary" onClick={copyCampaignLink}>
                    <Copy className="h-4 w-4" />
                    Copy campaign link
                  </Button>
                  <Button variant="secondary" onClick={shareCampaign}>
                    <Send className="h-4 w-4" />
                    Share campaign
                  </Button>
                  <Link
                    href={competitionPath}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/18 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/16"
                  >
                    Open full competition
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={buildCompetitionResultsPath(competitionId, contestant.categoryId)}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/18 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/16"
                  >
                    View results
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:w-[340px] lg:grid-cols-1">
                <div className="rounded-[24px] border border-white/12 bg-white/10 px-4 py-4 backdrop-blur-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/65">
                    Current standing
                  </div>
                  <div className="mt-3 text-lg font-semibold">
                    {getStandingLabel(displayRank)}
                  </div>
                  <div className="text-sm text-white/72">
                    {competition.showExactVoteCount && !competition.showRankOnly
                      ? `${formatCompactNumber(displayVotes)} votes`
                      : resultsCopy}
                  </div>
                </div>
                <div className="rounded-[24px] border border-white/12 bg-white/10 px-4 py-4 backdrop-blur-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/65">
                    Local voting window
                  </div>
                  <div className="mt-3 text-lg font-semibold">
                    {competition.votingEndAt
                      ? formatInViewerLocale(competition.votingEndAt, geo, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                          timeZoneName: "short",
                        })
                      : "Timing pending"}
                  </div>
                  <div className="text-sm text-white/72">
                    {geo.region
                      ? `Watching from ${geo.region} · ${geo.guessedCurrency || competition.currency}`
                      : geo.timeZone}
                  </div>
                </div>
                <div className="rounded-[24px] border border-white/12 bg-white/10 px-4 py-4 backdrop-blur-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/65">
                    Campaign reach
                  </div>
                  <div className="mt-3 text-lg font-semibold">
                    {formatCompactNumber(contestant.shareClicks)} visits
                  </div>
                  <div className="text-sm text-white/72">
                    {formatCompactNumber(contestant.shareConversions)} tracked conversions
                  </div>
                </div>
              </div>
            </div>
          </Panel>

          <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
            <LiveStatusPanel
              stream={stream}
              compact
              title="Campaign live state"
              description="This page stays attached to the competition stream so supporter-facing ranking cues feel active and trustworthy."
            />

            <Panel className="rounded-[28px]">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                {resultStory.eyebrow}
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                {resultStory.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                {resultStory.body}
              </p>

              <div className="mt-5 grid gap-3">
                <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                    <Trophy className="h-4 w-4" />
                    Results visibility
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{resultsCopy}</p>
                </div>

                {leadingEntry ? (
                  <div className="rounded-[20px] border border-black/6 px-4 py-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Category leader
                    </div>
                    <div className="mt-2 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                      {leadingEntry.contestantName}
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      {leadingEntry.rank ? `Rank #${leadingEntry.rank}` : "Standing available"} ·{" "}
                      {competition.showExactVoteCount && !competition.showRankOnly
                        ? `${formatCompactNumber(leadingEntry.totalVotes)} votes`
                        : "Public rank view"}
                    </div>
                    <Link
                      href={buildCompetitionResultsPath(
                        competitionId,
                        contestant.categoryId,
                      )}
                      className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#4A5A2F] transition hover:text-[#34411E]"
                    >
                      Open result board
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : null}
              </div>
            </Panel>
          </div>
        </div>

        {statusMessage ? (
          <div className="mt-6 rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
            {statusMessage}
          </div>
        ) : null}

        <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_410px]">
          <div className="space-y-6">
            <Panel className="rounded-[30px]">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                    Profile story
                  </div>
                  <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                    Why supporters land on this page
                  </h2>
                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    {contestant.bio ||
                      `${contestant.displayName}'s campaign profile is live and ready to collect direct traffic, referral-aware voting, and package purchases.`}
                  </p>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {contestant.departmentName ? (
                      <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                          Department
                        </div>
                        <div className="mt-2 text-sm font-semibold text-slate-950">
                          {contestant.departmentName}
                        </div>
                      </div>
                    ) : null}
                    {contestant.schoolName ? (
                      <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                          School
                        </div>
                        <div className="mt-2 text-sm font-semibold text-slate-950">
                          {contestant.schoolName}
                        </div>
                      </div>
                    ) : null}
                    {contestant.location ? (
                      <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                          Location
                        </div>
                        <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-950">
                          <MapPin className="h-4 w-4 text-[#5F673D]" />
                          {contestant.location}
                        </div>
                      </div>
                    ) : null}
                    <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Profile views
                      </div>
                      <div className="mt-2 text-sm font-semibold text-slate-950">
                        {formatCompactNumber(contestant.profileViews)} visits
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-[24px] border border-black/6 bg-white/75 px-4 py-4">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                    Share and referral
                  </div>
                  <div className="mt-3 space-y-3">
                    <div className="rounded-[18px] bg-[#F4F2E8] px-4 py-3">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Share code
                      </div>
                      <div className="mt-2 text-sm font-semibold text-slate-950">
                        {contestant.shareCode || "Direct campaign link"}
                      </div>
                    </div>
                    <div className="rounded-[18px] bg-[#F4F2E8] px-4 py-3">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Reach
                      </div>
                      <div className="mt-2 text-sm font-semibold text-slate-950">
                        {formatCompactNumber(contestant.shareClicks)} clicks
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatCompactNumber(contestant.shareConversions)} conversions tracked
                      </div>
                    </div>
                    <p className="text-sm leading-6 text-slate-600">
                      Votes cast from this campaign route preserve referral context whenever a share code is present.
                    </p>
                  </div>
                </div>
              </div>
            </Panel>

            <Panel className="rounded-[30px]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                    Campaign gallery
                  </div>
                  <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                    Media that can travel with the campaign
                  </h2>
                </div>
                {contestant.introVideoUrl ? (
                  <a
                    href={contestant.introVideoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#F4F2E8] px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-[#ECE8D8]"
                  >
                    <Play className="h-4 w-4" />
                    Watch intro
                  </a>
                ) : null}
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {(contestant.media.length ? contestant.media : [
                  {
                    id: "profile-fallback",
                    url: contestant.profileImageUrl,
                    thumbnailUrl: contestant.profileImageUrl,
                    title: "Campaign portrait",
                    caption: contestant.displayName,
                    isPrimary: true,
                  },
                ]).map((asset) => {
                  const assetUrl = routeToAsset(asset.url || asset.thumbnailUrl);

                  return (
                    <div
                      key={asset.id || asset.title || asset.url || "media"}
                      className="overflow-hidden rounded-[24px] border border-black/6 bg-white"
                    >
                      <div className="relative h-64 bg-[#ECE5CA]">
                        {assetUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={assetUrl}
                            alt={asset.title || contestant.displayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-3xl font-bold text-[#5F673D]">
                            {getInitials(contestant.displayName)}
                          </div>
                        )}
                        {asset.isPrimary ? (
                          <div className="absolute left-4 top-4 rounded-full bg-white/88 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-800">
                            Primary visual
                          </div>
                        ) : null}
                      </div>
                      <div className="px-4 py-4">
                        <div className="text-sm font-semibold text-slate-950">
                          {asset.title || "Campaign media"}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {asset.caption || "Ready to support sharing, profile polish, and campaign storytelling."}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel className="rounded-[30px]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                    Live race context
                  </div>
                  <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                    Help supporters understand the race around this contestant.
                  </h2>
                </div>
                <div className="rounded-full bg-[#F4F2E8] px-4 py-2 text-sm font-semibold text-slate-700">
                  {stream.lastSignalAt
                    ? `Last signal ${formatRelativeTime(stream.lastSignalAt)}`
                    : "Waiting for a live event"}
                </div>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
                <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                    Race snapshot
                  </div>
                  <div className="mt-3 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                    {getStandingLabel(displayRank)}
                  </div>
                  <div className="mt-2 text-sm leading-6 text-slate-600">
                    {leadingEntry && leadingEntry.contestantId !== contestant.id
                      ? competition.showExactVoteCount && !competition.showRankOnly
                        ? `${contestant.displayName} is ${formatCompactNumber(voteGapToLeader)} votes behind ${leadingEntry.contestantName}.`
                        : `${contestant.displayName} is chasing ${leadingEntry.contestantName} in the public standings.`
                      : `${contestant.displayName} is currently setting the pace in this category.`}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span className="rounded-full bg-white px-3 py-1.5">
                      {leaderboardCategory?.categoryName || contestant.categoryName}
                    </span>
                    <span className="rounded-full bg-white px-3 py-1.5">
                      {competition.resultsVisibility.replaceAll("_", " ")}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {nearbyEntries.length ? (
                    nearbyEntries.map((entry) => (
                      <div
                        key={entry.contestantId}
                        className={`grid gap-3 rounded-[22px] border px-4 py-4 md:grid-cols-[auto_minmax(0,1fr)_auto] ${
                          entry.contestantId === contestant.id
                            ? "border-[#5F673D]/22 bg-[#EEF2E5]"
                            : "border-black/6 bg-white"
                        }`}
                      >
                        <div className="text-xl font-bold tracking-[-0.04em] text-[#5F673D]">
                          #{entry.rank ?? "--"}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-950">
                            {entry.contestantName}
                          </div>
                          <div className="mt-1 text-sm text-slate-500">
                            {entry.contestantId === contestant.id
                              ? "This campaign page"
                              : "Nearby public competitor"}
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-slate-900 md:text-right">
                          {competition.showExactVoteCount && !competition.showRankOnly
                            ? `${formatCompactNumber(entry.totalVotes)} votes`
                            : entry.rank
                              ? `Rank #${entry.rank}`
                              : "Standing live"}
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      title="Leaderboard context is warming up"
                      description="As public votes or judge scores come in, the surrounding race will appear here."
                    />
                  )}
                </div>
              </div>
            </Panel>

            <Panel className="rounded-[30px]">
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Social links
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Follow and verify the contestant outside Votege.
              </h2>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {contestant.socialLinks.length ? (
                  contestant.socialLinks.map((link) => (
                    <a
                      key={`${link.platform}-${link.url || link.handle}`}
                      href={link.url || "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="group rounded-[22px] border border-black/6 bg-white px-4 py-4 transition hover:border-[#5F673D]/24 hover:bg-[#FBFAF4]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                            {getSocialLabel(link.platform)}
                          </div>
                          <div className="mt-2 text-sm font-semibold text-slate-950">
                            {link.handle || link.url || "Open profile"}
                          </div>
                        </div>
                        <ExternalLink className="h-4 w-4 text-slate-400 transition group-hover:text-[#5F673D]" />
                      </div>
                    </a>
                  ))
                ) : (
                  <EmptyState
                    title="No public social links yet"
                    description="Supporters can still share this Votege campaign page directly."
                  />
                )}
              </div>
            </Panel>
          </div>

          <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Panel id="support-panel" className="rounded-[30px]">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[#5F673D]" />
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                    Support this campaign
                  </div>
                  <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                    Vote for {contestant.displayName}
                  </h2>
                </div>
              </div>

              <div className="mt-6 rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[18px] bg-[#E4DFC9] text-base font-bold text-[#5F673D]">
                    {contestant.profileImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={contestant.profileImageUrl}
                        alt={contestant.displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(contestant.displayName)
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm text-slate-500">Active campaign</div>
                    <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                      {contestant.displayName}
                    </div>
                    <div className="mt-1 text-sm text-slate-600">
                      {contestant.categoryName || "Contestant"} ·{" "}
                      {competition.showExactVoteCount && !competition.showRankOnly
                        ? `${formatCompactNumber(displayVotes)} votes`
                        : getStandingLabel(displayRank)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-[24px] border border-black/6 px-4 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Referral-aware campaign
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      {effectiveShareCode
                        ? `Referral tracking is active for ${contestant.displayName}.`
                        : contestant.shareCode
                          ? "Campaign links will preserve this contestant's share code automatically."
                          : "Direct campaign links still route supporters to the right contestant."}
                    </div>
                  </div>
                  <Share2 className="h-5 w-5 text-[#5F673D]" />
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Button variant="secondary" onClick={copyCampaignLink}>
                    <Copy className="h-4 w-4" />
                    Copy link
                  </Button>
                  <Button variant="secondary" onClick={shareCampaign}>
                    <Send className="h-4 w-4" />
                    Share
                  </Button>
                </div>

                {contestant.shareCode ? (
                  <div className="mt-3 rounded-[18px] bg-[#F4F2E8] px-4 py-3 text-sm text-slate-700">
                    Share code: <span className="font-semibold">{contestant.shareCode}</span>
                    {effectiveShareCode
                      ? " · votes from this session keep that referral context."
                      : " · sharing this route activates referral attribution for this contestant."}
                  </div>
                ) : null}
              </div>

              {!session.isAuthenticated ? (
                <div className="mt-5 space-y-3">
                  <div className="text-sm font-semibold text-slate-800">
                    Free vote details
                  </div>
                  <Input
                    type="email"
                    value={freeVoteEmail}
                    onChange={(event) => setFreeVoteEmail(event.target.value)}
                    placeholder="Your email for verification"
                  />
                  <Input
                    value={freeVotePhone}
                    onChange={(event) => setFreeVotePhone(event.target.value)}
                    placeholder="Optional phone number"
                  />
                  {requiresFreeVoteIdentity ? (
                    <div className="rounded-[18px] bg-[#F3F1E8] px-4 py-3 text-sm text-slate-700">
                      This competition requires a valid email before a free vote can be submitted.
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="mt-5 rounded-[24px] bg-[#F3F1E8] px-4 py-4 text-sm text-slate-700">
                  Signed in as{" "}
                  <span className="font-semibold">
                    {session.user?.email || session.user?.username}
                  </span>
                  . Votes from this session will preserve the active campaign context.
                </div>
              )}

              <div className="mt-5 grid gap-3">
                <Button
                  className="w-full justify-center"
                  onClick={submitFreeVote}
                  disabled={freeVoteMutation.isPending || !canSubmitFreeVote}
                >
                  {freeVoteMutation.isPending ? "Submitting free vote..." : "Cast free vote"}
                </Button>

                <div className="rounded-[24px] border border-black/6 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Wallet vote
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        Balance: {competitionWallet?.balance ?? 0} votes
                      </div>
                    </div>
                    <CreditCard className="h-5 w-5 text-[#5F673D]" />
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                    <Input
                      type="number"
                      min={1}
                      max={500}
                      value={paidVoteQuantity}
                      onChange={(event) =>
                        setPaidVoteQuantity(Number(event.target.value) || 1)
                      }
                    />
                    <Button
                      variant="secondary"
                      onClick={submitPaidVote}
                      disabled={paidVoteMutation.isPending || !canSubmitPaidVote}
                    >
                      {paidVoteMutation.isPending ? "Sending..." : "Use wallet votes"}
                    </Button>
                  </div>

                  {!session.isAuthenticated ? (
                    <div className="mt-3 text-sm text-slate-500">
                      Sign in first to spend wallet votes on this campaign.
                    </div>
                  ) : (competitionWallet?.balance ?? 0) < paidVoteQuantity ? (
                    <div className="mt-3 text-sm text-slate-500">
                      You need more wallet votes for this action. Buy a package below or lower the quantity.
                    </div>
                  ) : null}
                </div>
              </div>
            </Panel>

            <Panel className="rounded-[30px]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                    Vote packages
                  </div>
                  <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                    Fuel this campaign
                  </h2>
                  <div className="mt-2 text-sm text-slate-500">
                    {geo.region === "NG" || geo.guessedCurrency === "NGN"
                      ? "This visitor will be routed toward a Nigeria-friendly checkout flow."
                      : `This visitor is browsing in ${geo.guessedCurrency || competition.currency} context.`}
                  </div>
                </div>
                <Gift className="h-5 w-5 text-[#5F673D]" />
              </div>

              <div className="mt-6 space-y-4">
                {paidPackageStatusMessage ? (
                  <div className="rounded-[18px] border border-[#D8C9AE] bg-[#F3E8DA] px-4 py-3 text-sm text-[#7A3F31]">
                    {paidPackageStatusMessage}
                  </div>
                ) : null}
                {featuredPackage ? (
                  <div className="rounded-[26px] bg-[linear-gradient(135deg,#5F673D,#85732D)] px-5 py-5 text-white">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="rounded-full bg-white/12 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/80">
                          Featured package
                        </div>
                        <div className="mt-4 text-2xl font-bold tracking-[-0.05em]">
                          {featuredPackage.name}
                        </div>
                        <div className="mt-2 text-sm leading-7 text-white/80">
                          {featuredPackage.merchandisingCopy}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold">
                          {formatCurrency(featuredPackage.price, featuredPackage.currency)}
                        </div>
                        <div className="mt-2 text-sm text-white/72">
                          {featuredPackage.totalVotes} total votes
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/78">
                        {featuredPackage.badge}
                      </span>
                      {featuredPackage.costPerVote !== null ? (
                        <span className="text-sm text-white/78">
                          About {formatCurrency(featuredPackage.costPerVote, featuredPackage.currency)} per vote
                        </span>
                      ) : null}
                    </div>

                    <Button
                      className="mt-5 w-full justify-center bg-white text-slate-950 shadow-none hover:bg-white/92"
                      onClick={() => buyPackage(featuredPackage.id)}
                      disabled={checkoutMutation.isPending || !canBuyPackages}
                    >
                      {checkoutMutation.isPending ? "Starting checkout..." : "Buy featured package"}
                    </Button>
                  </div>
                ) : null}

                {merchandisedPackages.length ? (
                  merchandisedPackages.map((votePackage) => (
                    <div
                      key={votePackage.id}
                      className="rounded-[24px] border border-black/6 bg-white px-4 py-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div
                            className={`inline-flex rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${votePackage.badgeTone}`}
                          >
                            {votePackage.badge}
                          </div>
                          <div className="mt-3 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                            {votePackage.name}
                          </div>
                          <div className="mt-1 text-sm leading-6 text-slate-500">
                            {votePackage.merchandisingCopy}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold text-slate-950">
                            {formatCurrency(votePackage.price, votePackage.currency)}
                          </div>
                          <div className="mt-1 text-sm text-slate-500">
                            {votePackage.totalVotes} votes
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-sm text-slate-500">
                          {votePackage.costPerVote !== null
                            ? `${formatCurrency(votePackage.costPerVote, votePackage.currency)} per vote`
                            : "Flexible support bundle"}
                        </div>
                        <Button
                          variant="secondary"
                          onClick={() => buyPackage(votePackage.id)}
                          disabled={checkoutMutation.isPending || !canBuyPackages}
                        >
                          Buy package
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    title="No live packages yet"
                    description="Supporters can still cast free or wallet votes while the organizer finalizes package offers."
                  />
                )}
              </div>
            </Panel>

            <Panel className="rounded-[30px]">
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Support journey
              </div>
              <div className="mt-3 space-y-3">
                <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                    <Share2 className="h-4 w-4 text-[#5F673D]" />
                    Share the campaign
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Use the dedicated campaign link so supporters land directly on the right contestant.
                  </p>
                </div>
                <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                    <Clock3 className="h-4 w-4 text-[#5F673D]" />
                    Keep the timing local
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Vote closing time is localized for the current viewer, while the competition still keeps its own timezone rules.
                  </p>
                </div>
                <div className="rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                    <Globe className="h-4 w-4 text-[#5F673D]" />
                    Use the right checkout
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Nigeria-leaning visitors are steered toward Paystack, while other markets prefer Stripe-first checkout.
                  </p>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </main>
    </div>
  );
}
