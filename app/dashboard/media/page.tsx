"use client";

import Image from "next/image";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, ImagePlus, Layers3, Trash2 } from "lucide-react";

import { competitionsApi, mediaApi } from "@/lib/api";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
import {
  getPreferredMediaProvider,
  uploadManagedFile,
} from "@/lib/media-upload";
import { hasAnyPermission } from "@/lib/permissions";
import {
  WorkspaceHero,
  WorkspaceStatCard,
} from "@/components/shared/workspace-hero";
import { NoPermission } from "@/components/shared/no-permission";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { formatDate, formatFileSize } from "@/lib/utils";

export default function MediaPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();

  const canAccess = hasAnyPermission(session.permissions, ["MEDIA_UPLOAD", "MEDIA_MANAGE"]);
  const canManage = hasAnyPermission(session.permissions, ["MEDIA_MANAGE"]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);
  const [activeTab, setActiveTab] = useState("upload");
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [myAssetStatusFilter, setMyAssetStatusFilter] = useState("");
  const [myAssetTypeFilter, setMyAssetTypeFilter] = useState("");
  const [myAssetsSkip, setMyAssetsSkip] = useState(0);
  const [myAssetsTake, setMyAssetsTake] = useState(12);
  const [competitionAssetStatusFilter, setCompetitionAssetStatusFilter] = useState("");
  const [competitionAssetTypeFilter, setCompetitionAssetTypeFilter] = useState("");
  const [competitionAssetsSkip, setCompetitionAssetsSkip] = useState(0);
  const [competitionAssetsTake, setCompetitionAssetsTake] = useState(12);
  const [provider, setProvider] = useState(getPreferredMediaProvider() ?? "");
  const [purpose, setPurpose] = useState("dashboard-upload");
  const [uploading, setUploading] = useState(false);

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "media-manageable"],
    queryFn: () => competitionsApi.listManageable({ take: 50 }),
    enabled: canManage,
  });

  const activeCompetitionId =
    competitionsQuery.data?.items.some((item) => item.id === selectedCompetitionId)
      ? selectedCompetitionId
      : competitionsQuery.data?.items[0]?.id ?? "";

  const myAssetsQuery = useQuery({
    queryKey: [
      "media",
      "mine",
      myAssetStatusFilter,
      myAssetTypeFilter,
      myAssetsSkip,
      myAssetsTake,
    ],
    queryFn: () =>
      mediaApi.listMine({
        status: myAssetStatusFilter || undefined,
        type: myAssetTypeFilter || undefined,
        skip: myAssetsSkip,
        take: myAssetsTake,
      }),
    enabled: canAccess,
  });

  const competitionAssetsQuery = useQuery({
    queryKey: [
      "media",
      "competition",
      activeCompetitionId,
      competitionAssetStatusFilter,
      competitionAssetTypeFilter,
      competitionAssetsSkip,
      competitionAssetsTake,
    ],
    queryFn: () =>
      mediaApi.listCompetition(activeCompetitionId, {
        status: competitionAssetStatusFilter || undefined,
        type: competitionAssetTypeFilter || undefined,
        skip: competitionAssetsSkip,
        take: competitionAssetsTake,
      }),
    enabled: canManage && Boolean(activeCompetitionId),
  });

  const accessLinkMutation = useMutation({
    mutationFn: mediaApi.createAccessLink,
    onSuccess(result) {
      setStatusMessage("Signed access link opened in a new tab.");
      window.open(result.accessUrl, "_blank", "noopener,noreferrer");
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: mediaApi.delete,
    onSuccess() {
      setStatusMessage("Asset deleted.");
      void queryClient.invalidateQueries({ queryKey: ["media", "mine"] });
      void queryClient.invalidateQueries({
        queryKey: ["media", "competition", activeCompetitionId],
      });
    },
  });

  if (!canAccess) {
    return <NoPermission />;
  }

  const myAssets = myAssetsQuery.data?.items ?? [];
  const competitionAssets = competitionAssetsQuery.data?.items ?? [];
  const readyAssets = myAssets.filter((asset) => asset.status === "READY").length;
  const imageAssets = myAssets.filter((asset) => asset.type === "IMAGE").length;

  const handleFileSelection = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploading(true);
    setStatusMessage(null);

    try {
      await uploadManagedFile(file, {
        provider: (provider || undefined) as "CLOUDINARY" | "S3" | undefined,
        competitionId: activeCompetitionId || undefined,
        purpose: purpose || undefined,
      });

      setStatusMessage("Asset uploaded and completed successfully.");
      void queryClient.invalidateQueries({ queryKey: ["media", "mine"] });
      void queryClient.invalidateQueries({
        queryKey: ["media", "competition", activeCompetitionId],
      });
      event.target.value = "";
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "The media upload failed.",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="media-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Media pipeline"
        title="Keep uploads, library management, and competition assets in one visual workspace."
        description="Use the same managed pipeline for competition banners, contestant portraits, documents, and reusable creative assets without leaving the dashboard."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <Layers3 className="h-3.5 w-3.5" />
            Managed storage workflow
          </div>
        }
        aside={
          <>
            <div className="rounded-[22px] bg-[#F3F1E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                Selected competition
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {competitionsQuery.data?.items.find((item) => item.id === activeCompetitionId)?.title ||
                  "No competition scope"}
              </div>
              <div className="mt-2 text-sm text-slate-500">
                {activeCompetitionId
                  ? `${competitionAssets.length} competition-scoped assets visible here.`
                  : "Uploads can stay global or be linked to a competition."}
              </div>
            </div>

            {myAssetsQuery.error ? (
              <div className="rounded-[22px] bg-[#FBF1ED] px-4 py-4 text-sm text-[#8A3B2E]">
                {myAssetsQuery.error instanceof Error
                  ? myAssetsQuery.error.message
                  : "Media assets could not be loaded right now."}
              </div>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <WorkspaceStatCard
          label="My assets"
          value={myAssets.length}
          hint="Visible in your current media library"
        />
        <WorkspaceStatCard
          label="Ready assets"
          value={readyAssets}
          hint="Completed and reusable in competition flows"
        />
        <WorkspaceStatCard
          label="Image assets"
          value={imageAssets}
          hint="Image-heavy creative inventory"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: "upload",
            label: "Upload",
            hint: "Send files through the managed media pipeline.",
          },
          {
            value: "library",
            label: "My library",
            hint: "Browse your uploaded media assets.",
          },
          ...(canManage
            ? [
                {
                  value: "competition-assets",
                  label: "Competition assets",
                  hint: "Review assets linked to the selected competition.",
                },
              ]
            : []),
        ]}
      />

      {activeTab === "upload" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <ImagePlus className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Upload
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Direct media pipeline
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-4">
            {canManage ? (
              <Select
                value={activeCompetitionId}
                onChange={(event) => setSelectedCompetitionId(event.target.value)}
              >
                <option value="">No competition</option>
                {competitionsQuery.data?.items.map((competition) => (
                  <option key={competition.id} value={competition.id}>
                    {competition.title}
                  </option>
                ))}
              </Select>
            ) : null}

            <Select
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
            >
              <option value="">Auto provider</option>
              <option value="CLOUDINARY">Cloudinary</option>
              <option value="S3">S3</option>
            </Select>

            <Input
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="contestant-headshot"
            />

            <label className="rounded-[24px] border border-dashed border-[#5F673D]/26 bg-[#F8F6EF] px-4 py-5 text-sm text-slate-600">
              <div className="font-medium text-slate-900">
                Choose a file to upload
              </div>
              <div className="mt-2 text-sm text-slate-500">
                The frontend will request a signed upload target, send the file,
                then complete the asset in the backend.
              </div>
              <input
                type="file"
                className="mt-4 block w-full text-sm"
                onChange={handleFileSelection}
                disabled={uploading}
              />
            </label>

            <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm leading-7 text-slate-600">
              {uploading
                ? "Uploading asset..."
                : "Ready for image, video, audio, or document uploads."}
            </div>
          </div>
        </Panel>
      ) : null}

      {activeTab === "library" ? (
        <Panel className="rounded-[30px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                My assets
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Uploaded media library
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                value={myAssetStatusFilter}
                onChange={(event) => {
                  setMyAssetStatusFilter(event.target.value);
                  setMyAssetsSkip(0);
                }}
              >
                <option value="">All statuses</option>
                {["PENDING", "READY", "FAILED", "DELETED"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
              <Select
                value={myAssetTypeFilter}
                onChange={(event) => {
                  setMyAssetTypeFilter(event.target.value);
                  setMyAssetsSkip(0);
                }}
              >
                <option value="">All asset types</option>
                {["IMAGE", "VIDEO", "AUDIO", "DOCUMENT"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {myAssetsQuery.isLoading ? (
              <div className="lg:col-span-2 py-10 text-center text-sm text-slate-500">
                Loading your media library...
              </div>
            ) : myAssets.length ? (
              myAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="overflow-hidden rounded-[24px] border border-black/6"
                >
                  <div className="relative h-52 bg-[#F4F2E8]">
                    {asset.thumbnailUrl || asset.secureUrl ? (
                      <Image
                        src={asset.thumbnailUrl || asset.secureUrl || ""}
                        alt={asset.originalFilename || "Uploaded asset"}
                        fill
                        sizes="(min-width: 1024px) 24vw, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-500">
                        {asset.type}
                      </div>
                    )}
                  </div>
                  <div className="space-y-3 px-4 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="font-medium text-slate-950">
                        {asset.originalFilename || asset.id}
                      </div>
                      <StatusBadge value={asset.status} />
                    </div>
                    <div className="text-sm text-slate-500">
                      {asset.provider} · {asset.type} ·{" "}
                      {asset.byteSize ? formatFileSize(asset.byteSize) : "Unknown size"}
                    </div>
                    <div className="text-sm text-slate-500">
                      Uploaded {formatDate(asset.createdAt)}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => accessLinkMutation.mutate(asset.id)}
                      >
                        <ExternalLink className="h-4 w-4" />
                        Open
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => deleteAssetMutation.mutate(asset.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No uploaded assets yet"
                description="Upload your first asset to test the storage pipeline end-to-end."
              />
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={myAssetsQuery.data?.count ?? 0}
              skip={myAssetsSkip}
              take={myAssetsTake}
              onPageChange={setMyAssetsSkip}
              onPageSizeChange={(nextTake) => {
                setMyAssetsTake(nextTake);
                setMyAssetsSkip(0);
              }}
              itemLabel="assets"
            />
          </div>
        </Panel>
      ) : null}

      {canManage && activeTab === "competition-assets" ? (
        <Panel className="rounded-[30px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Competition assets
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Shared media in the selected competition
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                value={competitionAssetStatusFilter}
                onChange={(event) => {
                  setCompetitionAssetStatusFilter(event.target.value);
                  setCompetitionAssetsSkip(0);
                }}
              >
                <option value="">All statuses</option>
                {["PENDING", "READY", "FAILED", "DELETED"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
              <Select
                value={competitionAssetTypeFilter}
                onChange={(event) => {
                  setCompetitionAssetTypeFilter(event.target.value);
                  setCompetitionAssetsSkip(0);
                }}
              >
                <option value="">All asset types</option>
                {["IMAGE", "VIDEO", "AUDIO", "DOCUMENT"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {competitionAssetsQuery.isLoading ? (
              <div className="lg:col-span-3 py-10 text-center text-sm text-slate-500">
                Loading competition assets...
              </div>
            ) : competitionAssets.length ? (
              competitionAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-[24px] border border-black/6 px-4 py-4"
                >
                  <div className="font-medium text-slate-950">
                    {asset.originalFilename || asset.id}
                  </div>
                  <div className="mt-2 text-sm text-slate-500">
                    {asset.type} · {asset.provider} ·{" "}
                    {asset.byteSize ? formatFileSize(asset.byteSize) : "Unknown size"}
                  </div>
                  <div className="mt-2 text-sm text-slate-500">
                    {asset.contestantId || "No contestant scope"}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No competition assets yet"
                description="Assets tied to the selected competition will be visible here."
              />
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={competitionAssetsQuery.data?.count ?? 0}
              skip={competitionAssetsSkip}
              take={competitionAssetsTake}
              onPageChange={setCompetitionAssetsSkip}
              onPageSizeChange={(nextTake) => {
                setCompetitionAssetsTake(nextTake);
                setCompetitionAssetsSkip(0);
              }}
              itemLabel="competition assets"
            />
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
