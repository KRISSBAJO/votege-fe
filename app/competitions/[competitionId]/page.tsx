"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Copy,
  CreditCard,
  Gift,
  Send,
  Share2,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

import {
  competitionsApi,
  contestantsApi,
  paymentsApi,
  votingApi,
} from "@/lib/api";
import type { VotePackage } from "@/lib/api/contracts";
import { useOptionalSession } from "@/hooks/use-auth";
import { formatInViewerLocale, useBrowserGeo } from "@/hooks/use-browser-geo";
import { useCompetitionStream } from "@/hooks/use-competition-stream";
import { useStatusToast } from "@/hooks/use-status-toast";
import { LiveStatusPanel } from "@/components/shared/live-status-panel";
import { SiteHeader } from "@/components/shared/site-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import {
  buildCompetitionResultsPath,
  buildContestantCampaignPath,
  buildMerchandisedPackages,
  getCompetitionMomentLabel,
  getResultsVisibilityCopy,
} from "@/lib/public-experience";
import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
  getInitials,
  formatRelativeTime,
} from "@/lib/utils";

type RegistrationFormState = {
  categoryId: string;
  fullName: string;
  displayName: string;
  email: string;
  phone: string;
  bio: string;
};

export default function CompetitionDetailPage() {
  const params = useParams<{ competitionId: string }>();
  const competitionId = params.competitionId;
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useOptionalSession();
  const geo = useBrowserGeo();

  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [selectedContestantId, setSelectedContestantId] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return new URLSearchParams(window.location.search).get("contestant") ?? "";
  });
  const [contestantSort, setContestantSort] = useState<
    "TOP_VOTES" | "A_Z" | "NEWEST"
  >("TOP_VOTES");
  const [freeVoteEmail, setFreeVoteEmail] = useState("");
  const [freeVotePhone, setFreeVotePhone] = useState("");
  const [paidVoteQuantity, setPaidVoteQuantity] = useState(5);
  const [activeShareCode] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return new URLSearchParams(window.location.search).get("share") ?? "";
  });
  const [registrationForm, setRegistrationForm] = useState<RegistrationFormState>({
    categoryId: "",
    fullName: "",
    displayName: "",
    email: "",
    phone: "",
    bio: "",
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useStatusToast(statusMessage);

  const deferredSearch = useDeferredValue(search);

  const competitionQuery = useQuery({
    queryKey: ["competitions", "detail", competitionId],
    queryFn: () => competitionsApi.get(competitionId),
  });

  const competition = competitionQuery.data;
  const activeCategoryId =
    competition?.categories.some((category) => category.id === selectedCategoryId)
      ? selectedCategoryId
      : competition?.categories[0]?.id || "";
  const registrationCategoryId = registrationForm.categoryId;

  const stream = useCompetitionStream(
    competitionId,
    Boolean(competitionQuery.data?.allowLeaderboard),
  );

  const contestantsQuery = useQuery({
    queryKey: ["contestants", competitionId, "public", activeCategoryId, deferredSearch],
    queryFn: () =>
      contestantsApi.listPublic(competitionId, {
        categoryId: activeCategoryId || undefined,
        search: deferredSearch || undefined,
        take: 50,
      }),
  });

  const leaderboardQuery = useQuery({
    queryKey: ["leaderboard", competitionId, activeCategoryId],
    queryFn: () =>
      votingApi.leaderboard(competitionId, {
        categoryId: activeCategoryId || undefined,
      }),
    enabled: Boolean(competitionQuery.data?.allowLeaderboard),
  });

  const packagesQuery = useQuery({
    queryKey: ["packages", competitionId, activeCategoryId],
    queryFn: () =>
      paymentsApi.listPackages(competitionId, {
        categoryId: activeCategoryId || undefined,
        take: 20,
    }),
    enabled: Boolean(competitionQuery.data?.enablePaidVoting),
  });

  const faqsQuery = useQuery({
    queryKey: ["competitions", competitionId, "faqs", "public"],
    queryFn: () => competitionsApi.faqs.list(competitionId),
  });

  const announcementsQuery = useQuery({
    queryKey: ["competitions", competitionId, "announcements", "public"],
    queryFn: () => competitionsApi.announcements.list(competitionId),
  });

  const walletsQuery = useQuery({
    queryKey: ["wallets", competitionId],
    queryFn: () => paymentsApi.wallets(competitionId),
    enabled: session.isAuthenticated,
  });

  const contestants = useMemo(() => {
    return [...(contestantsQuery.data?.items ?? [])].sort((left, right) => {
      if (contestantSort === "A_Z") {
        return left.displayName.localeCompare(right.displayName);
      }

      if (contestantSort === "NEWEST") {
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      }

      return right.totalVotesCached - left.totalVotesCached;
    });
  }, [contestantsQuery.data?.items, contestantSort]);

  const activeContestantId =
    contestants.some((contestant) => contestant.id === selectedContestantId)
      ? selectedContestantId
      : activeShareCode
        ? contestants.find((contestant) => contestant.shareCode === activeShareCode)?.id ??
          contestants[0]?.id ??
          ""
      : contestants[0]?.id ?? "";

  const selectedContestant = useMemo(
    () => contestants.find((contestant) => contestant.id === activeContestantId) ?? null,
    [activeContestantId, contestants],
  );

  const shareLinkedContestant = useMemo(
    () =>
      activeShareCode
        ? contestants.find((contestant) => contestant.shareCode === activeShareCode) ?? null
        : null,
    [activeShareCode, contestants],
  );

  const effectiveShareCode =
    activeShareCode &&
    selectedContestant?.shareCode &&
    activeShareCode === selectedContestant.shareCode
      ? activeShareCode
      : undefined;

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
  const activeLeaderboardCategory =
    leaderboardQuery.data?.categories.find(
      (category) => category.categoryId === activeCategoryId,
    ) ?? leaderboardQuery.data?.categories[0] ?? null;
  const activeLeaderEntry = activeLeaderboardCategory?.entries[0] ?? null;
  const resultSpotlightContestant =
    activeLeaderEntry
      ? contestants.find((contestant) => contestant.id === activeLeaderEntry.contestantId) ??
        null
      : null;
  const resultsVisibilityCopy = competition
    ? getResultsVisibilityCopy(
        competition.resultsVisibility,
        competition.showRankOnly,
        competition.showExactVoteCount,
      )
    : "";
  const paidPackageStatusMessage = !competition
    ? null
    : !competition.enablePaidVoting
      ? "Paid vote packages are not enabled for this competition."
      : competition.status !== "VOTING_OPEN"
        ? "Paid vote checkout is only available while voting is active."
        : null;
  const canBuyPackages = !paidPackageStatusMessage;

  const requiresFreeVoteIdentity =
    !session.isAuthenticated && Boolean(competition?.requireFreeVoteVerification);
  const hasFreeVoteEmail =
    freeVoteEmail.trim().length > 3 && freeVoteEmail.includes("@");
  const canSubmitFreeVote =
    Boolean(selectedContestant) && (!requiresFreeVoteIdentity || hasFreeVoteEmail);
  const canSubmitPaidVote =
    Boolean(selectedContestant) &&
    session.isAuthenticated &&
    paidVoteQuantity > 0 &&
    (competitionWallet?.balance ?? 0) >= paidVoteQuantity;
  const hasRegistrationCategories = (competition?.categories.length ?? 0) > 0;
  const canManageRegistrationCategories =
    session.hasPermission("CATEGORY_CREATE") ||
    session.hasPermission("COMPETITION_UPDATE");
  const canSubmitRegistration =
    hasRegistrationCategories &&
    Boolean(registrationCategoryId) &&
    registrationForm.fullName.trim().length > 2 &&
    registrationForm.displayName.trim().length > 1 &&
    registrationForm.email.trim().includes("@");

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

  const registerMutation = useMutation({
    mutationFn: async (payload: RegistrationFormState) => {
      const draft = await contestantsApi.registrations.create(competitionId, payload);
      return contestantsApi.registrations.submit(competitionId, draft.id);
    },
    onSuccess() {
      setStatusMessage("Registration submitted for review.");
      setRegistrationForm((current) => ({
        ...current,
        fullName: "",
        displayName: "",
        email: "",
        phone: "",
        bio: "",
      }));
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not submit the contestant registration.",
      );
    },
  });

  const submitFreeVote = () => {
    if (!selectedContestant) {
      return;
    }

    setStatusMessage(null);
    freeVoteMutation.mutate({
      competitionId,
      categoryId: selectedContestant.categoryId,
      contestantId: selectedContestant.id,
      voterEmail: session.user?.email || freeVoteEmail || undefined,
      voterPhone: freeVotePhone || undefined,
      shareCode: effectiveShareCode,
    });
  };

  const submitPaidVote = () => {
    if (!selectedContestant) {
      return;
    }

    if (!session.isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(`/competitions/${competitionId}`)}`);
      return;
    }

    setStatusMessage(null);
    paidVoteMutation.mutate({
      competitionId,
      categoryId: selectedContestant.categoryId,
      contestantId: selectedContestant.id,
      quantity: paidVoteQuantity,
      shareCode: effectiveShareCode,
    });
  };

  const buyPackage = (votePackage: VotePackage) => {
    if (paidPackageStatusMessage) {
      setStatusMessage(paidPackageStatusMessage);
      return;
    }

    if (!session.isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(`/competitions/${competitionId}`)}`);
      return;
    }

    setStatusMessage(null);
    checkoutMutation.mutate({
      competitionId,
      votePackageId: votePackage.id,
      provider: geo.region === "NG" || geo.guessedCurrency === "NGN" ? "PAYSTACK" : "STRIPE",
      countryCode: geo.region || undefined,
      quantity: 1,
      successUrl: `${window.location.origin}/payments/success?competitionId=${competitionId}`,
      cancelUrl: `${window.location.origin}/payments/cancel?competitionId=${competitionId}`,
    });
  };

  const submitRegistration = () => {
    setStatusMessage(null);
    registerMutation.mutate({
      ...registrationForm,
      categoryId: registrationCategoryId,
    });
  };

  const copyCompetitionLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatusMessage("Competition link copied.");
    } catch {
      setStatusMessage("Could not copy the competition link.");
    }
  };

  const buildContestantShareLink = (contestantId?: string, shareCode?: string | null) => {
    if (!contestantId) {
      return "";
    }

    const path = buildContestantCampaignPath(competitionId, contestantId, shareCode);

    if (typeof window === "undefined") {
      return path;
    }

    return new URL(path, window.location.origin).toString();
  };

  const copySelectedContestantLink = async () => {
    if (!selectedContestant) {
      return;
    }

    const shareUrl = buildContestantShareLink(
      selectedContestant.id,
      selectedContestant.shareCode,
    );

    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMessage(`${selectedContestant.displayName}'s campaign link copied.`);
    } catch {
      setStatusMessage("Could not copy the contestant campaign link.");
    }
  };

  const shareSelectedContestant = async () => {
    if (!selectedContestant) {
      return;
    }

    const shareUrl = buildContestantShareLink(
      selectedContestant.id,
      selectedContestant.shareCode,
    );

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${selectedContestant.displayName} on ${competition?.title || "Votege"}`,
          text: `Support ${selectedContestant.displayName} in ${competition?.title || "this competition"}.`,
          url: shareUrl,
        });
        setStatusMessage("Share sheet opened.");
        return;
      } catch {
        // Fall back to clipboard below if the share sheet is canceled or unavailable.
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMessage(`${selectedContestant.displayName}'s campaign link copied.`);
    } catch {
      setStatusMessage("Could not share the contestant link from this browser.");
    }
  };

  const jumpToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
      <SiteHeader />

      <main
        className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
        data-testid="public-competition-page"
      >
        {competition ? (
          <>
            <Panel className="overflow-hidden rounded-[30px] border border-[#D8D3BF] bg-[#F5F0E3] p-4 text-[#162033] shadow-[0_28px_90px_rgba(57,63,44,0.12)] sm:p-5 lg:p-6">
              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.38fr)_320px] xl:grid-cols-[minmax(0,1.45fr)_360px]">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge value={competition.status} />
                    <span className="rounded-full bg-[#E4DAB6] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5B5A2F]">
                      {competition.visibility} · {competition.votingMode.replaceAll("_", " ")}
                    </span>
                  </div>
                  <h1 className="font-display mt-4 max-w-4xl text-[clamp(2rem,4.1vw,3.4rem)] font-bold leading-[0.97] tracking-[-0.055em] text-[#111827]">
                    {competition.title}
                  </h1>
                  <p className="mt-3 max-w-3xl text-sm leading-6 text-[#4F6278] sm:text-[15px]">
                    {competition.description ||
                      competition.shortDescription ||
                      "This competition is fully connected to the Votege backend for live voting, packages, and contestant registration."}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {competition.categories.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => setSelectedCategoryId(category.id)}
                        className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                          activeCategoryId === category.id
                            ? "bg-[#5F673D] text-white shadow-[0_12px_28px_rgba(95,103,61,0.18)]"
                            : "bg-white text-[#415067] hover:bg-[#EEF0E6]"
                        }`}
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <div className="rounded-[20px] border border-[#DCD6C5] bg-white/88 px-4 py-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                        Voting window
                      </div>
                      <div className="mt-1.5 text-[15px] font-semibold text-[#162033]">
                        {competition.votingStartAt
                          ? formatDate(competition.votingStartAt)
                          : "TBA"}
                      </div>
                      <div className="text-sm text-[#68798C]">
                        to{" "}
                        {competition.votingEndAt
                          ? formatDate(competition.votingEndAt)
                          : "TBA"}
                      </div>
                    </div>
                    <div className="rounded-[20px] border border-[#DCD6C5] bg-white/88 px-4 py-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                        Wallet
                      </div>
                      <div className="mt-1.5 text-[15px] font-semibold text-[#162033]">
                        {competitionWallet
                          ? `${competitionWallet.balance} votes`
                          : "Sign in to load"}
                      </div>
                      <div className="text-sm text-[#68798C]">
                        {competition.currency} · {competition.timezone}
                      </div>
                    </div>
                    <div className="rounded-[20px] border border-[#DCD6C5] bg-white/88 px-4 py-3.5 sm:col-span-2 xl:col-span-1">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                        Live signal
                      </div>
                      <div className="mt-1.5 text-[15px] font-semibold text-[#162033]">
                        {stream.connectionState === "live"
                          ? stream.freshness === "fresh"
                            ? "Fresh stream"
                            : "Waiting on new events"
                          : stream.connectionState === "connecting"
                            ? stream.isRecovering
                              ? "Reconnecting"
                              : "Connecting"
                            : "Offline"}
                      </div>
                      <div className="text-sm text-[#68798C]">
                        {stream.lastSignalAt
                          ? `${stream.eventCount} events · ${formatRelativeTime(stream.lastSignalAt)}`
                          : "Waiting for leaderboard activity"}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Button
                      className="px-3.5 py-2 text-[13px]"
                      variant="secondary"
                      onClick={() => jumpToSection("contestants-section")}
                    >
                      Browse contestants
                    </Button>
                    <Button
                      className="px-3.5 py-2 text-[13px]"
                      variant="secondary"
                      onClick={() => jumpToSection("vote-panel-section")}
                    >
                      Go to vote panel
                    </Button>
                    <Button
                      className="px-3.5 py-2 text-[13px]"
                      variant="secondary"
                      onClick={() => jumpToSection("register-section")}
                    >
                      Apply now
                    </Button>
                    <Link href={buildCompetitionResultsPath(competitionId, activeCategoryId)}>
                      <Button className="px-3.5 py-2 text-[13px]" variant="secondary">
                        View results
                      </Button>
                    </Link>
                    <Button
                      className="px-3.5 py-2 text-[13px]"
                      variant="secondary"
                      onClick={copyCompetitionLink}
                    >
                      <Copy className="h-4 w-4" />
                      Copy link
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  {competition.bannerImageUrl || competition.thumbnailUrl ? (
                    <div className="relative aspect-[16/10] min-h-[190px] overflow-hidden rounded-[24px] border border-[#D8D3BF] bg-[#D9D4C4] shadow-[0_16px_42px_rgba(57,63,44,0.14)]">
                      <Image
                        src={competition.bannerImageUrl || competition.thumbnailUrl || ""}
                        alt={competition.title}
                        fill
                        priority
                        sizes="(min-width: 1280px) 360px, (min-width: 1024px) 320px, 100vw"
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.04),rgba(17,24,39,0.18)_54%,rgba(17,24,39,0.54)_100%)]" />
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/78">
                          Competition cover
                        </div>
                        <div className="mt-1.5 text-base font-semibold text-white">
                          {getCompetitionMomentLabel(competition.status)}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[20px] border border-[#DCD6C5] bg-white px-4 py-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                        Categories
                      </div>
                      <div className="mt-1.5 text-[1.7rem] font-bold leading-none text-[#162033]">
                        {competition.categories.length}
                      </div>
                    </div>
                    <div className="rounded-[20px] border border-[#DCD6C5] bg-white px-4 py-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                        Contestants
                      </div>
                      <div className="mt-1.5 text-[1.7rem] font-bold leading-none text-[#162033]">
                        {contestants.length}
                      </div>
                    </div>
                    <div className="rounded-[20px] border border-[#DCD6C5] bg-white px-4 py-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                        Packages
                      </div>
                      <div className="mt-1.5 text-[1.7rem] font-bold leading-none text-[#162033]">
                        {packagesQuery.data?.count ?? 0}
                      </div>
                    </div>
                    <div className="rounded-[20px] border border-[#DCD6C5] bg-white px-4 py-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#75839A]">
                        Your local view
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
                </div>
              </div>
            </Panel>

            {statusMessage ? (
              <div className="mt-6 rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
                {statusMessage}
              </div>
            ) : null}

            <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
              <LiveStatusPanel
                stream={stream}
                title="Live public experience"
                description="This page listens for leaderboard, vote, and competition-state updates so supporters can trust what they are seeing."
              />

              <Panel className="rounded-[28px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Result and market context
                </div>
                <div className="mt-3 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                  {activeLeaderEntry
                    ? competition.status === "COMPLETED"
                      ? `${activeLeaderEntry.contestantName} owns the published spotlight`
                      : `${activeLeaderEntry.contestantName} is setting the pace`
                    : shareLinkedContestant
                      ? `${shareLinkedContestant.displayName}'s campaign is active`
                      : "Audience-aware checkout and sharing"}
                </div>
                <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                  <p>
                    {activeLeaderEntry
                      ? `${getCompetitionMomentLabel(competition.status)} in ${activeLeaderboardCategory?.categoryName || "this category"}. ${resultsVisibilityCopy}`
                      : shareLinkedContestant
                      ? `Votes cast while ${shareLinkedContestant.displayName} stays selected will carry their share code so the organizer can measure referral performance.`
                      : "Create contestant-specific links, copy them quickly, and let the page steer payment expectations toward the visitor's region and currency."}
                  </p>
                  <p>
                    {geo.region
                      ? `Detected market: ${geo.region} · ${geo.guessedCurrency || competition.currency}. ${geo.region === "NG" || geo.guessedCurrency === "NGN" ? "Paystack-ready routing is preferred for this visitor." : "Stripe-first checkout is preferred for this visitor."}`
                      : `Detected timezone: ${geo.timeZone}. Currency context will default to ${competition.currency}.`}
                  </p>
                </div>

                {resultSpotlightContestant ? (
                  <div className="mt-4 rounded-[20px] bg-[#F4F2E8] px-4 py-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                      {competition.status === "COMPLETED" ? "Winner view" : "Campaign spotlight"}
                    </div>
                    <div className="mt-2 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                      {resultSpotlightContestant.displayName}
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      {competition.showExactVoteCount && !competition.showRankOnly
                        ? `${formatCompactNumber(activeLeaderEntry?.totalVotes ?? resultSpotlightContestant.totalVotesCached)} votes`
                        : `Rank #${activeLeaderEntry?.rank ?? resultSpotlightContestant.rankCached ?? "--"}`}
                    </div>

                    <Button
                      className="mt-4 w-full justify-center"
                      onClick={() =>
                        router.push(
                          buildContestantCampaignPath(
                            competitionId,
                            resultSpotlightContestant.id,
                            resultSpotlightContestant.shareCode,
                          ),
                        )
                      }
                    >
                      Open spotlight page
                    </Button>
                    <Link
                      href={buildCompetitionResultsPath(
                        competitionId,
                        activeLeaderboardCategory?.categoryId,
                      )}
                    >
                      <Button className="mt-2 w-full justify-center" variant="secondary">
                        View result board
                      </Button>
                    </Link>
                  </div>
                ) : null}
              </Panel>
            </div>

            <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_420px]">
              <div className="space-y-6">
                <Panel id="contestants-section" className="rounded-[30px]">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                        Contestants
                      </div>
                      <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                        Discover approved contestants and choose who to support.
                      </h2>
                    </div>
                    <div className="w-full max-w-sm">
                      <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search contestants..."
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                      <span className="rounded-full bg-[#F4F2E8] px-3 py-1.5">
                        {contestants.length} contestants in this view
                      </span>
                      <span className="rounded-full bg-[#F4F2E8] px-3 py-1.5">
                        {competition.categories.length} categories
                      </span>
                    </div>
                    <div className="w-full max-w-[220px]">
                      <Select
                        value={contestantSort}
                        onChange={(event) =>
                          setContestantSort(
                            event.target.value as "TOP_VOTES" | "A_Z" | "NEWEST",
                          )
                        }
                      >
                        <option value="TOP_VOTES">Top votes</option>
                        <option value="A_Z">Name A-Z</option>
                        <option value="NEWEST">Newest first</option>
                      </Select>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-4">
                    {contestants.length ? (
                      contestants.map((contestant) => (
                        <div
                          key={contestant.id}
                          className={`rounded-[22px] border px-3 py-3 transition ${
                            activeContestantId === contestant.id
                              ? "border-[#5F673D]/24 bg-[#F4F4EC]"
                              : "border-black/6 bg-white hover:border-[#5F673D]/18"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedContestantId(contestant.id)}
                            className="grid w-full gap-3 text-left md:grid-cols-[64px_minmax(0,1fr)_auto] md:items-center"
                          >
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
                              <div className="flex flex-wrap items-center gap-3">
                                <h3 className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                                  {contestant.displayName}
                                </h3>
                                <StatusBadge value={contestant.status} />
                              </div>
                              <p className="mt-1.5 text-sm text-slate-500">
                                {contestant.categoryName || "Contestant"} ·{" "}
                                {contestant.location || "Profile published"}
                              </p>
                              <p className="mt-2 line-clamp-1 text-sm leading-6 text-slate-600">
                                {contestant.bio ||
                                  "This contestant profile is already synced from the backend and available for voting."}
                              </p>
                            </div>
                            <div className="flex flex-col items-start gap-1 md:items-end">
                              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                                Total votes
                              </div>
                              <div className="text-xl font-bold tracking-[-0.05em] text-slate-950">
                                {formatCompactNumber(contestant.totalVotesCached)}
                              </div>
                            </div>
                          </button>

                          <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-black/6 pt-3">
                            <Button
                              variant="secondary"
                              onClick={() =>
                                router.push(
                                  buildContestantCampaignPath(
                                    competitionId,
                                    contestant.id,
                                    contestant.shareCode,
                                  ),
                                )
                              }
                            >
                              Open campaign page
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <EmptyState
                        title="No contestants match this filter"
                        description="Try a different category or search phrase."
                      />
                    )}
                  </div>
                </Panel>

                <Panel id="leaderboard-section" className="rounded-[30px]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Trophy className="h-5 w-5 text-[#5F673D]" />
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                          Leaderboard
                        </div>
                        <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                          Live category standings
                        </h2>
                      </div>
                    </div>
                    <div
                      className={`rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                        stream.connectionState === "live"
                          ? "bg-[#E7F2E5] text-[#365227]"
                          : stream.connectionState === "connecting"
                            ? "bg-[#F3EEDB] text-[#6B6738]"
                            : "bg-[#F6EAE7] text-[#8A3B2E]"
                      }`}
                    >
                      {stream.connectionState === "live"
                        ? "Live updates on"
                        : stream.connectionState === "connecting"
                          ? "Connecting live updates"
                          : "Live updates paused"}
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-slate-500">
                    {stream.lastEventAt
                      ? `Last stream event ${formatDate(stream.lastEventAt)}.`
                      : "The leaderboard will refresh here as votes, reversals, and judge updates arrive."}
                  </div>

                  <div className="mt-6 space-y-5">
                    {leaderboardQuery.data?.categories.some(
                      (category) => category.entries.length > 0,
                    ) ? (
                      leaderboardQuery.data?.categories.map((category) => (
                        <div key={category.categoryId} className="space-y-3">
                          <div className="text-sm font-semibold text-slate-700">
                            {category.categoryName}
                          </div>
                          <div className="space-y-3">
                            {category.entries.slice(0, 5).map((entry) => (
                              <div
                                key={entry.contestantId}
                                className="grid gap-3 rounded-[22px] bg-[#F4F2E8] px-4 py-3 md:grid-cols-[auto_minmax(0,1fr)_auto_auto]"
                              >
                                <div className="text-lg font-bold tracking-[-0.04em] text-[#5F673D]">
                                  #{entry.rank ?? "--"}
                                </div>
                                <div className="font-medium text-slate-900">
                                  {entry.contestantName}
                                </div>
                                <div className="text-sm text-slate-500">
                                  {competition.showRankOnly
                                    ? "Rank visible"
                                    : competition.showExactVoteCount
                                      ? `${entry.totalVotes} votes`
                                      : "Votes hidden"}
                                </div>
                                <div className="text-sm font-semibold text-slate-900">
                                  {competition.resultsVisibility === "RANK_ONLY"
                                    ? `#${entry.rank ?? "--"}`
                                    : entry.finalScore}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <EmptyState
                        title="Leaderboard not ready yet"
                        description="Votes, judge scores, or public visibility settings have not produced a leaderboard feed yet."
                      />
                    )}
                  </div>
                </Panel>

                <Panel className="rounded-[30px]">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                        Announcements
                      </div>
                      <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                        Stay up to date
                      </h2>
                      <div className="mt-6 space-y-3">
                        {announcementsQuery.data?.items.length ? (
                          announcementsQuery.data.items.slice(0, 4).map((announcement) => (
                            <div
                              key={announcement.id}
                              className="rounded-[22px] bg-[#F4F2E8] px-4 py-4"
                            >
                              <div className="flex flex-wrap items-center gap-3">
                                <StatusBadge
                                  value={
                                    announcement.isPublished ? "PUBLISHED" : "DRAFT"
                                  }
                                />
                                <div className="text-sm text-slate-500">
                                  {announcement.publishedAt
                                    ? formatDate(announcement.publishedAt)
                                    : "Latest update"}
                                </div>
                              </div>
                              <div className="mt-3 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                                {announcement.title}
                              </div>
                              <p className="mt-2 text-sm leading-7 text-slate-600">
                                {announcement.body}
                              </p>
                            </div>
                          ))
                        ) : (
                          <EmptyState
                            title="No announcements published yet"
                            description="Competition updates from the organizer will appear here."
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                        FAQ
                      </div>
                      <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                        Common questions
                      </h2>
                      <div className="mt-6 space-y-3">
                        {faqsQuery.data?.items.length ? (
                          faqsQuery.data.items.slice(0, 6).map((faq) => (
                            <div
                              key={faq.id}
                              className="rounded-[22px] border border-black/6 px-4 py-4"
                            >
                              <div className="font-semibold text-slate-950">
                                {faq.question}
                              </div>
                              <p className="mt-2 text-sm leading-7 text-slate-600">
                                {faq.answer}
                              </p>
                            </div>
                          ))
                        ) : (
                          <EmptyState
                            title="No FAQ items yet"
                            description="Once the organizer adds common answers, they will show up here."
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </Panel>
              </div>

              <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
                <Panel id="vote-panel-section" className="rounded-[30px]">
                  <div className="flex items-center gap-3">
                    <Sparkles className="h-5 w-5 text-[#5F673D]" />
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                        Vote panel
                      </div>
                      <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                        {selectedContestant
                          ? `Support ${selectedContestant.displayName}`
                          : "Select a contestant"}
                      </h2>
                    </div>
                  </div>

                  {selectedContestant ? (
                    <div className="mt-6 space-y-6">
                      <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                        <div className="flex items-start gap-4">
                          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[18px] bg-[#E4DFC9] text-base font-bold text-[#5F673D]">
                            {selectedContestant.profileImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={selectedContestant.profileImageUrl}
                                alt={selectedContestant.displayName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              getInitials(selectedContestant.displayName)
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm text-slate-500">Selected contestant</div>
                            <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                              {selectedContestant.displayName}
                            </div>
                            <div className="mt-1 text-sm text-slate-600">
                              {selectedContestant.categoryName || "Contestant"} ·{" "}
                              {selectedContestant.totalVotesCached} total votes
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-[24px] border border-black/6 px-4 py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              Campaign sharing
                            </div>
                            <div className="mt-1 text-sm text-slate-500">
                              {effectiveShareCode
                                ? `Referral tracking is active for ${selectedContestant.displayName}.`
                                : selectedContestant.shareCode
                                  ? "Generate a contestant-specific link so traffic and vote intent can be attributed."
                                  : "This contestant can still be shared directly from this page."}
                            </div>
                          </div>
                          <Share2 className="h-5 w-5 text-[#5F673D]" />
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <Button variant="secondary" onClick={copySelectedContestantLink}>
                            <Copy className="h-4 w-4" />
                            Copy campaign link
                          </Button>
                          <Button variant="secondary" onClick={shareSelectedContestant}>
                            <Send className="h-4 w-4" />
                            Share contestant
                          </Button>
                        </div>

                        <Button
                          variant="secondary"
                          className="mt-3 w-full justify-center"
                          onClick={() =>
                            router.push(
                              buildContestantCampaignPath(
                                competitionId,
                                selectedContestant.id,
                                selectedContestant.shareCode,
                              ),
                            )
                          }
                        >
                          Open campaign page
                        </Button>

                        {selectedContestant.shareCode ? (
                          <div className="mt-3 rounded-[18px] bg-[#F4F2E8] px-4 py-3 text-sm text-slate-700">
                            Share code:{" "}
                            <span className="font-semibold">{selectedContestant.shareCode}</span>
                            {effectiveShareCode
                              ? " · votes from this session will preserve that referral context while this contestant remains selected."
                              : " · referral tracking activates automatically when supporters open the campaign link."}
                          </div>
                        ) : null}
                      </div>

                      {!session.isAuthenticated ? (
                        <div className="space-y-3">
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
                              This competition requires a valid email before a free
                              vote can be submitted.
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <div className="rounded-[24px] bg-[#F3F1E8] px-4 py-4 text-sm text-slate-700">
                          Signed in as{" "}
                          <span className="font-semibold">
                            {session.user?.email || session.user?.username}
                          </span>
                          . Your vote will use the authenticated session.
                        </div>
                      )}

                      <Button
                        className="w-full justify-center"
                        onClick={submitFreeVote}
                        disabled={freeVoteMutation.isPending || !canSubmitFreeVote}
                      >
                        {freeVoteMutation.isPending
                          ? "Submitting free vote..."
                          : "Cast free vote"}
                      </Button>

                      <div className="rounded-[24px] border border-black/6 px-4 py-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              Paid vote from wallet
                            </div>
                            <div className="mt-1 text-sm text-slate-500">
                              Current balance: {competitionWallet?.balance ?? 0} votes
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
                            {paidVoteMutation.isPending
                              ? "Sending..."
                              : "Use wallet votes"}
                          </Button>
                        </div>
                        {!session.isAuthenticated ? (
                          <div className="mt-3 text-sm text-slate-500">
                            Sign in first to spend wallet votes on this contestant.
                          </div>
                        ) : (competitionWallet?.balance ?? 0) < paidVoteQuantity ? (
                          <div className="mt-3 text-sm text-slate-500">
                            You need more wallet votes for this action. Buy a package
                            below or lower the vote quantity.
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6">
                      <EmptyState
                        title="Select a contestant first"
                        description="The vote panel will activate once a contestant is selected from the public list."
                      />
                    </div>
                  )}
                </Panel>

                <Panel id="register-section" className="rounded-[30px]">
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-[#5F673D]" />
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                        Contestant registration
                      </div>
                      <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                        Apply to this competition
                      </h2>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-4">
                    <Select
                      value={registrationCategoryId}
                      disabled={!hasRegistrationCategories}
                      onChange={(event) =>
                        setRegistrationForm((current) => ({
                          ...current,
                          categoryId: event.target.value,
                        }))
                      }
                    >
                      <option value="" disabled>
                        {hasRegistrationCategories
                          ? "Select category"
                          : "No categories available yet"}
                      </option>
                      {competition.categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </Select>
                    {!hasRegistrationCategories ? (
                      <div className="rounded-[18px] bg-[#F3F1E8] px-4 py-3 text-sm text-slate-700">
                        This competition does not have any categories open for
                        registration yet.
                        {canManageRegistrationCategories ? (
                          <>
                            {" "}
                            Add one in the{" "}
                            <Link
                              href={`/dashboard/competitions/${competitionId}`}
                              className="font-medium text-[var(--brand)] underline-offset-4 hover:underline"
                            >
                              competition workspace
                            </Link>
                            .
                          </>
                        ) : (
                          " The organizer needs to add at least one category first."
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">
                        Choose the category you want to enter.
                      </div>
                    )}
                    <Input
                      value={registrationForm.fullName}
                      onChange={(event) =>
                        setRegistrationForm((current) => ({
                          ...current,
                          fullName: event.target.value,
                        }))
                      }
                      placeholder="Full name"
                    />
                    <Input
                      value={registrationForm.displayName}
                      onChange={(event) =>
                        setRegistrationForm((current) => ({
                          ...current,
                          displayName: event.target.value,
                        }))
                      }
                      placeholder="Display name"
                    />
                    <Input
                      type="email"
                      value={registrationForm.email}
                      onChange={(event) =>
                        setRegistrationForm((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                      placeholder="Email"
                    />
                    <Input
                      value={registrationForm.phone}
                      onChange={(event) =>
                        setRegistrationForm((current) => ({
                          ...current,
                          phone: event.target.value,
                        }))
                      }
                      placeholder="Phone"
                    />
                    <Textarea
                      value={registrationForm.bio}
                      onChange={(event) =>
                        setRegistrationForm((current) => ({
                          ...current,
                          bio: event.target.value,
                        }))
                      }
                      placeholder="Short bio"
                    />
                    <Button
                      className="w-full justify-center"
                      onClick={submitRegistration}
                      disabled={registerMutation.isPending || !canSubmitRegistration}
                    >
                      {registerMutation.isPending
                        ? "Submitting..."
                        : "Submit registration"}
                    </Button>
                    {!canSubmitRegistration ? (
                      <div className="rounded-[18px] bg-[#F3F1E8] px-4 py-3 text-sm text-slate-700">
                        {hasRegistrationCategories
                          ? "Choose a category, then add a full name, display name, and valid email to submit the application."
                          : "Registration will open once at least one category has been added to this competition."}
                      </div>
                    ) : null}
                  </div>
                </Panel>

                <Panel id="packages-section" className="rounded-[30px]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                        Vote packages
                      </div>
                      <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                        Buy vote packages
                      </h2>
                      <div className="mt-2 text-sm text-slate-500">
                        {geo.region === "NG" || geo.guessedCurrency === "NGN"
                          ? "This visitor will be routed toward a Nigeria-friendly checkout experience."
                          : `This visitor is browsing in ${geo.guessedCurrency || competition.currency} context.`}
                      </div>
                    </div>
                    <Link href="/dashboard">
                      <Button variant="ghost">Dashboard</Button>
                    </Link>
                  </div>

                  <div className="mt-6 space-y-4">
                    {paidPackageStatusMessage ? (
                      <div className="rounded-[18px] border border-[#D8C9AE] bg-[#F3E8DA] px-4 py-3 text-sm text-[#7A3F31]">
                        {paidPackageStatusMessage}
                      </div>
                    ) : null}
                    {merchandisedPackages.length ? (
                      <>
                        {featuredPackage ? (
                          <div className="rounded-[26px] bg-[linear-gradient(135deg,#5F673D,#85732D)] px-5 py-5 text-white">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div>
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/88">
                                  <Gift className="h-3.5 w-3.5" />
                                  Featured package
                                </div>
                                <div className="mt-4 text-2xl font-semibold tracking-[-0.05em]">
                                  {featuredPackage.name}
                                </div>
                                <div className="mt-3 max-w-md text-sm leading-7 text-white/78">
                                  {featuredPackage.merchandisingCopy}
                                </div>
                              </div>
                              <div className="text-left sm:text-right">
                                <div className="rounded-full bg-white/14 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/88">
                                  {featuredPackage.badge}
                                </div>
                                <div className="mt-4 text-3xl font-bold tracking-[-0.06em]">
                                  {formatCurrency(
                                    featuredPackage.price,
                                    featuredPackage.currency,
                                  )}
                                </div>
                                <div className="mt-1 text-sm text-white/74">
                                  {featuredPackage.totalVotes} total votes
                                  {featuredPackage.costPerVote !== null
                                    ? ` · ${formatCurrency(featuredPackage.costPerVote, featuredPackage.currency)} per vote`
                                    : ""}
                                </div>
                              </div>
                            </div>
                            <Button
                              className="mt-5 w-full justify-center bg-white text-slate-950 hover:bg-white/92"
                              onClick={() => buyPackage(featuredPackage)}
                              disabled={checkoutMutation.isPending || !canBuyPackages}
                            >
                              Buy featured package
                              <ArrowRight className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : null}

                        <div className="grid gap-4">
                          {merchandisedPackages.slice(featuredPackage ? 1 : 0).map((votePackage) => (
                            <div
                              key={votePackage.id}
                              className="rounded-[24px] border border-black/6 px-4 py-4"
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <div
                                    className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${votePackage.badgeTone}`}
                                  >
                                    {votePackage.badge}
                                  </div>
                                  <div className="mt-3 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                                    {votePackage.name}
                                  </div>
                                  <div className="mt-2 text-sm leading-7 text-slate-500">
                                    {votePackage.merchandisingCopy}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-xl font-bold tracking-[-0.05em] text-slate-950">
                                    {formatCurrency(votePackage.price, votePackage.currency)}
                                  </div>
                                  <div className="text-sm text-slate-500">
                                    {votePackage.totalVotes} total votes
                                  </div>
                                  {votePackage.costPerVote !== null ? (
                                    <div className="mt-1 text-xs text-slate-400">
                                      {formatCurrency(
                                        votePackage.costPerVote,
                                        votePackage.currency,
                                      )}{" "}
                                      per vote
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                              <Button
                                variant="secondary"
                                className="mt-4 w-full justify-center"
                                onClick={() => buyPackage(votePackage)}
                                disabled={checkoutMutation.isPending || !canBuyPackages}
                              >
                                Buy package
                                <ArrowRight className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <EmptyState
                        title="No public vote packages yet"
                        description="An organizer can add packages from the dashboard as soon as paid voting is configured."
                      />
                    )}
                  </div>
                </Panel>
              </div>
            </div>
          </>
        ) : competitionQuery.isLoading ? (
          <div className="py-20 text-center text-sm text-slate-500">
            Loading competition...
          </div>
        ) : (
          <EmptyState
            title="Competition not found"
            description="This record may be private, archived, or unavailable from the current API environment."
            action={
              <Link href="/competitions">
                <Button>Back to competitions</Button>
              </Link>
            }
          />
        )}
      </main>
    </div>
  );
}
