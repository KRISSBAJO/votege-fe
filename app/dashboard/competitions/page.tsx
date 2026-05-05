"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ImagePlus, Sparkles } from "lucide-react";

import { competitionsApi, organizationsApi } from "@/lib/api";
import type { MediaAsset } from "@/lib/api/contracts";
import { useStatusToast } from "@/hooks/use-status-toast";
import {
  getPreferredMediaProvider,
  uploadManagedFile,
} from "@/lib/media-upload";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { ManagedImageField } from "@/components/shared/managed-image-field";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { formatDate } from "@/lib/utils";
import { slugify } from "@/lib/slug";

function resolveAssetUrl(asset: MediaAsset | null) {
  return asset?.secureUrl || asset?.publicUrl || asset?.thumbnailUrl || "";
}

function formatProviderLabel(provider: string | null | undefined) {
  if (!provider) {
    return "Auto";
  }

  return provider
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export default function DashboardCompetitionsPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [activeTab, setActiveTab] = useState("library");
  const [statusFilter, setStatusFilter] = useState("");
  const [competitionsSkip, setCompetitionsSkip] = useState(0);
  const [competitionsTake, setCompetitionsTake] = useState(12);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [status, setStatus] = useState("DRAFT");
  const [visibility, setVisibility] = useState("PUBLIC");
  const [registrationMode, setRegistrationMode] = useState("REVIEW_REQUIRED");
  const [votingMode, setVotingMode] = useState("FREE_AND_PAID");
  const [resultsVisibility, setResultsVisibility] = useState("RANK_ONLY");
  const [timezone, setTimezone] = useState("Africa/Lagos");
  const [currency, setCurrency] = useState("NGN");
  const [bannerAsset, setBannerAsset] = useState<MediaAsset | null>(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);

  const organizationsQuery = useQuery({
    queryKey: ["organizations", "selection"],
    queryFn: () => organizationsApi.list({ take: 100 }),
  });

  const competitionsQuery = useQuery({
    queryKey: [
      "competitions",
      "manageable",
      deferredSearch,
      statusFilter,
      competitionsSkip,
      competitionsTake,
    ],
    queryFn: () =>
      competitionsApi.listManageable({
        search: deferredSearch || undefined,
        status: statusFilter || undefined,
        skip: competitionsSkip,
        take: competitionsTake,
      }),
  });

  const createCompetitionMutation = useMutation({
    mutationFn: competitionsApi.create,
    onSuccess(result) {
      setStatusMessage("Competition created.");
      setTitle("");
      setSlug("");
      setShortDescription("");
      setBannerAsset(null);
      void queryClient.invalidateQueries({ queryKey: ["competitions"] });
      void queryClient.invalidateQueries({ queryKey: ["organizations"] });
      void queryClient.invalidateQueries({ queryKey: ["competitions", "manageable"] });
      setTimeout(() => {
        window.location.href = `/dashboard/competitions/${result.id}`;
      }, 150);
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create competition.",
      );
    },
  });

  const handleBannerSelection = async (file: File) => {
    setIsUploadingBanner(true);
    setStatusMessage(null);

    try {
      const asset = await uploadManagedFile(file, {
        provider: getPreferredMediaProvider(),
        type: "IMAGE",
        purpose: "competition-banner",
      });

      setBannerAsset(asset);
      setStatusMessage("Competition cover uploaded successfully.");
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Competition cover upload failed.",
      );
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const bannerUrl = resolveAssetUrl(bannerAsset);
  const preferredProvider = getPreferredMediaProvider();
  const preferredProviderLabel = formatProviderLabel(preferredProvider);
  const isCreateTab = activeTab === "create";

  return (
    <div className="space-y-6">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-[32px] border border-white/70 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.72),transparent_22%),linear-gradient(135deg,#EEF1E3_0%,#FAF7EE_52%,#F2E6C9_100%)] px-5 py-5 shadow-[0_22px_54px_rgba(29,33,20,0.07)] sm:px-6">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="flex flex-col justify-between">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/84 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D] shadow-[0_10px_24px_rgba(29,33,20,0.05)]">
              <Sparkles className="h-3.5 w-3.5" />
              Votege competition studio
            </div>
            <h1 className="font-display mt-4 max-w-[11ch] text-[clamp(2rem,3.2vw,3.35rem)] font-bold leading-[0.96] tracking-[-0.06em] text-slate-950">
              {isCreateTab
                ? "Build a competition that looks launch-ready."
                : "Run your competition library with more control."}
            </h1>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[22px] border border-black/6 bg-white/72 px-4 py-3.5 backdrop-blur-sm">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Manageable
                </div>
                <div className="font-display mt-2 text-[1.8rem] font-bold tracking-[-0.045em] text-slate-950">
                  {competitionsQuery.data?.count ?? 0}
                </div>
                <div className="mt-1 text-sm leading-6 text-slate-500">
                  competitions in your workspace
                </div>
              </div>
              <div className="rounded-[22px] border border-black/6 bg-white/72 px-4 py-3.5 backdrop-blur-sm">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Organizations
                </div>
                <div className="font-display mt-2 text-[1.8rem] font-bold tracking-[-0.045em] text-slate-950">
                  {organizationsQuery.data?.count ?? 0}
                </div>
                <div className="mt-1 text-sm leading-6 text-slate-500">
                  linked operational entities
                </div>
              </div>
              <div className="rounded-[22px] border border-black/6 bg-white/72 px-4 py-3.5 backdrop-blur-sm">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Media route
                </div>
                <div className="font-display mt-2 max-w-full break-words text-[1.45rem] font-semibold leading-[1.05] tracking-[-0.035em] text-slate-950">
                  {preferredProviderLabel}
                </div>
                <div className="mt-1 text-sm leading-6 text-slate-500">
                  default asset upload provider
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[28px] border border-black/6 bg-[#FDFCF7] p-3.5 shadow-[0_18px_44px_rgba(29,33,20,0.08)]">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  {isCreateTab ? "Preview card" : "Studio snapshot"}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {isCreateTab
                    ? "How the competition currently presents."
                    : "A compact view of the current create setup."}
                </div>
              </div>
              <div className="rounded-full bg-[#F3F1E8] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-600">
                {bannerAsset ? "Cover ready" : "Awaiting cover"}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[24px]">
              {bannerUrl ? (
                <div className="relative aspect-[1.42/1]">
                  <Image
                    src={bannerUrl}
                    alt={title || "Competition preview"}
                    fill
                    sizes="(min-width: 1280px) 28vw, 100vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.05),rgba(17,24,39,0.12)_38%,rgba(17,24,39,0.84)_100%)]" />
                </div>
              ) : (
                <div className="aspect-[1.42/1] bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.46),transparent_24%),linear-gradient(135deg,#56603D_0%,#726535_48%,#C49A48_100%)]" />
              )}

              <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3">
                <StatusBadge value={status} className="bg-white/88 text-slate-900" />
                <div className="rounded-full bg-black/24 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/92 backdrop-blur-sm">
                  {currency} · {timezone}
                </div>
              </div>

              <div className="absolute inset-x-0 bottom-0 p-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/72">
                  {visibility} · {resultsVisibility.replaceAll("_", " ")}
                </div>
                <div className="font-display mt-2 text-[1.6rem] font-bold leading-[0.96] tracking-[-0.055em] text-white">
                  {title || "Your competition preview"}
                </div>
                <p className="mt-2 max-w-[24rem] text-[13px] leading-6 text-white/84">
                  {shortDescription ||
                    "Upload a striking banner, define the program settings, and launch a public-facing Votege competition card that feels ready on day one."}
                </p>
              </div>
            </div>

            <div className="mt-3 grid gap-2 rounded-[22px] bg-[#F3F1E8] p-3.5 text-sm text-slate-600 sm:grid-cols-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Registration
                </div>
                <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-900">
                  {registrationMode.replaceAll("_", " ")}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Voting
                </div>
                <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-900">
                  {votingMode.replaceAll("_", " ")}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Cover image
                </div>
                <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-900">
                  {bannerAsset ? "Ready" : "Required"}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Results
                </div>
                <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-900">
                  {resultsVisibility.replaceAll("_", " ")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: "library",
            label: "Competition library",
            hint: "Browse and open the competitions already in your workspace.",
          },
          {
            value: "create",
            label: "Create competition",
            hint: "Build a new competition from its cover image forward.",
          },
        ]}
      />

      {activeTab === "library" ? (
        <Panel className="rounded-[32px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Your competitions
              </div>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.06em] text-slate-950">
                Active studio board
              </h2>
            </div>
            <div className="w-full max-w-sm">
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setCompetitionsSkip(0);
                  }}
                  placeholder="Search manageable competitions..."
                />
                <Select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setCompetitionsSkip(0);
                  }}
                >
                  <option value="">All statuses</option>
                  {[
                    "DRAFT",
                    "SCHEDULED",
                    "REGISTRATION_OPEN",
                    "REGISTRATION_CLOSED",
                    "VOTING_OPEN",
                    "JUDGING_OPEN",
                    "COMPLETED",
                    "ARCHIVED",
                    "CANCELLED",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {competitionsQuery.data?.items.length ? (
              competitionsQuery.data.items.map((competition) => {
                const competitionImage =
                  competition.bannerImageUrl || competition.thumbnailUrl || null;

                return (
                  <article
                    key={competition.id}
                    className="flex h-full flex-col overflow-hidden rounded-[24px] border border-black/6 bg-[#FCFBF6] p-3 shadow-[0_16px_36px_rgba(29,33,20,0.06)]"
                  >
                    <div className="relative overflow-hidden rounded-[24px]">
                      {competitionImage ? (
                        <div className="relative aspect-[1.68/1]">
                          <Image
                            src={competitionImage}
                            alt={competition.title}
                            fill
                            sizes="(min-width: 1536px) 18vw, (min-width: 1280px) 22vw, (min-width: 768px) 42vw, 100vw"
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.08),rgba(17,24,39,0.12)_38%,rgba(17,24,39,0.82)_100%)]" />
                        </div>
                      ) : (
                        <div className="aspect-[1.22/1] bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.4),transparent_22%),linear-gradient(135deg,#55603C_0%,#6B6738_42%,#C29B4E_100%)]" />
                      )}

                      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
                        <StatusBadge value={competition.status} className="bg-white/88 text-slate-900" />
                        <div className="rounded-full bg-black/22 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/92 backdrop-blur-sm">
                          {competition.currency} · {competition.timezone}
                        </div>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-3.5">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/72">
                          {competition.visibility} ·{" "}
                          {competition.votingMode.replaceAll("_", " ")}
                        </div>
                        <h3 className="font-display mt-1.5 max-w-[12ch] text-[1.12rem] font-semibold leading-[0.98] tracking-[-0.045em] text-white sm:text-[1.22rem]">
                          {competition.title}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-[13px] leading-5.5 text-slate-600">
                      {competition.shortDescription ||
                        "Ready for public discovery, registration, judging, and paid or free voting."}
                    </p>

                    <div className="mt-3 grid gap-2 rounded-[20px] bg-[#F3F1E8] p-3 text-sm text-slate-600">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                            Registration
                          </div>
                          <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-900">
                            {competition.registrationMode.replaceAll("_", " ")}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                            Results
                          </div>
                          <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-900">
                            {competition.resultsVisibility.replaceAll("_", " ")}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 border-t border-black/5 pt-2">
                        <span className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                          Updated
                        </span>
                        <span className="text-[13px] font-semibold text-slate-900">
                          {formatDate(competition.updatedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={`/dashboard/competitions/${competition.id}`}
                        className="min-w-[160px] flex-1"
                      >
                        <Button className="w-full justify-center text-sm">
                          Open studio
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                      <div className="flex gap-2">
                        <Link href="/dashboard/analytics">
                          <Button variant="secondary" className="px-3 text-sm">
                            Analytics
                          </Button>
                        </Link>
                        <Link href={`/dashboard/competitions/${competition.id}/control`}>
                          <Button variant="secondary" className="px-3 text-sm">
                            Control
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="md:col-span-2 xl:col-span-3 2xl:col-span-4">
                <EmptyState
                  title="No manageable competitions yet"
                  description="Create the first Votege competition from the launch pad on the right."
                />
              </div>
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={competitionsQuery.data?.count ?? 0}
              skip={competitionsSkip}
              take={competitionsTake}
              onPageChange={setCompetitionsSkip}
              onPageSizeChange={(nextTake) => {
                setCompetitionsTake(nextTake);
                setCompetitionsSkip(0);
              }}
              itemLabel="competitions"
            />
          </div>
        </Panel>
      ) : null}

      {activeTab === "create" ? (
        <Panel className="rounded-[32px]">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5F673D]/10 text-[#5F673D]">
              <ImagePlus className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Create competition
              </div>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.06em] text-slate-950">
                Build the public face before launch
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                A strong cover image is required. Votege will use it across
                discovery cards, competition pages, and organizer workspaces.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <ManagedImageField
              title="Competition cover image"
              description="Use a sharp poster, flyer, or branded hero visual. This is required before the competition can be created."
              previewUrl={bannerUrl}
              shape="banner"
              providerLabel={preferredProviderLabel}
              actionLabel="Upload banner"
              replaceLabel="Replace banner"
              emptyDescription="Add the wide hero image that will lead discovery cards, competition pages, and organizer workspaces."
              helperNote={
                bannerAsset
                  ? "Cover ready. This uploaded asset will become both the banner and thumbnail when the competition is created."
                  : "A banner is required before you can create the competition."
              }
              onSelectFile={handleBannerSelection}
              onRemove={() => setBannerAsset(null)}
              uploading={isUploadingBanner}
            />

            <div className="grid gap-4">
              <Input
                value={title}
                onChange={(event) => {
                  const value = event.target.value;
                  setTitle(value);
                  setSlug((current) => (current ? current : slugify(value)));
                }}
                placeholder="Campus Face of the Year"
              />
              <Input
                value={slug}
                onChange={(event) => setSlug(slugify(event.target.value))}
                placeholder="campus-face-2026"
              />
              <Textarea
                value={shortDescription}
                onChange={(event) => setShortDescription(event.target.value)}
                placeholder="Describe the program, the audience moment, and why people should vote."
              />
              <Select
                value={organizationId}
                onChange={(event) => setOrganizationId(event.target.value)}
              >
                <option value="">No organization</option>
                {organizationsQuery.data?.items.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </Select>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {["DRAFT", "SCHEDULED", "REGISTRATION_OPEN"].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>
                <Select
                  value={visibility}
                  onChange={(event) => setVisibility(event.target.value)}
                >
                  {["PUBLIC", "UNLISTED", "PRIVATE"].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={registrationMode}
                  onChange={(event) => setRegistrationMode(event.target.value)}
                >
                  {[
                    "REVIEW_REQUIRED",
                    "OPEN_SELF_SERVICE",
                    "INVITE_ONLY",
                    "ADMIN_ONLY",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>
                <Select
                  value={votingMode}
                  onChange={(event) => setVotingMode(event.target.value)}
                >
                  {["FREE_AND_PAID", "FREE_ONLY", "PAID_ONLY", "HYBRID"].map(
                    (value) => (
                      <option key={value} value={value}>
                        {value.replaceAll("_", " ")}
                      </option>
                    ),
                  )}
                </Select>
              </div>
              <Select
                value={resultsVisibility}
                onChange={(event) => setResultsVisibility(event.target.value)}
              >
                {["RANK_ONLY", "SCORE_ONLY", "FULL_PUBLIC", "HIDDEN"].map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  placeholder="Africa/Lagos"
                />
                <Input
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                  placeholder="NGN"
                />
              </div>

              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm leading-7 text-slate-600">
                {bannerAsset
                  ? "Cover ready. The competition will be created with both banner and thumbnail URLs derived from the uploaded asset."
                  : "Upload a competition cover image to unlock creation."}
              </div>

              <Button
                className="w-full justify-center"
                onClick={() =>
                  createCompetitionMutation.mutate({
                    title,
                    slug,
                    shortDescription: shortDescription || undefined,
                    organizationId: organizationId || undefined,
                    status,
                    visibility,
                    registrationMode,
                    votingMode,
                    resultsVisibility,
                    timezone,
                    currency,
                    bannerImageUrl: bannerUrl || undefined,
                    thumbnailUrl:
                      bannerAsset?.thumbnailUrl ||
                      bannerAsset?.secureUrl ||
                      bannerAsset?.publicUrl ||
                      undefined,
                  })
                }
                disabled={
                  createCompetitionMutation.isPending ||
                  isUploadingBanner ||
                  !title ||
                  !slug ||
                  !bannerUrl
                }
              >
                {createCompetitionMutation.isPending
                  ? "Creating..."
                  : "Create competition"}
              </Button>
            </div>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
