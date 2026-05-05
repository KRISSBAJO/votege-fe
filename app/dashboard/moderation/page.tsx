"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ShieldAlert } from "lucide-react";

import { competitionsApi, contestantsApi, moderationApi } from "@/lib/api";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
import { hasAnyPermission } from "@/lib/permissions";
import { NoPermission } from "@/components/shared/no-permission";
import {
  WorkspaceHero,
  WorkspaceStatCard,
} from "@/components/shared/workspace-hero";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/utils";

function safeParseDetails(value: string): Record<string, unknown> | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  return JSON.parse(trimmed) as Record<string, unknown>;
}

export default function ModerationPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();
  const canAccess = hasAnyPermission(session.permissions, ["MODERATION_MANAGE"]);

  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [contestantSearch, setContestantSearch] = useState("");
  const [contestantStatus, setContestantStatus] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [selectedContestantId, setSelectedContestantId] = useState("");
  const [reason, setReason] = useState("Action recorded from the global moderation center.");
  const [detailsJson, setDetailsJson] = useState("");
  const [activeTab, setActiveTab] = useState("queue");
  const [contestantsSkip, setContestantsSkip] = useState(0);
  const [contestantsTake, setContestantsTake] = useState(12);
  const [actionsSkip, setActionsSkip] = useState(0);
  const [actionsTake, setActionsTake] = useState(12);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "moderation-manageable"],
    queryFn: () => competitionsApi.listManageable({ take: 100 }),
    enabled: canAccess,
  });

  const activeCompetitionId =
    competitionsQuery.data?.items.some((item) => item.id === selectedCompetitionId)
      ? selectedCompetitionId
      : competitionsQuery.data?.items[0]?.id ?? "";

  const competitionQuery = useQuery({
    queryKey: ["competitions", "detail", activeCompetitionId],
    queryFn: () => competitionsApi.get(activeCompetitionId),
    enabled: canAccess && Boolean(activeCompetitionId),
  });

  const contestantsQuery = useQuery({
    queryKey: [
      "contestants",
      activeCompetitionId,
      "moderation",
      contestantSearch,
      contestantStatus,
      contestantsSkip,
      contestantsTake,
    ],
    queryFn: () =>
      contestantsApi.listManageable(activeCompetitionId, {
        search: contestantSearch || undefined,
        status: contestantStatus || undefined,
        skip: contestantsSkip,
        take: contestantsTake,
      }),
    enabled: canAccess && Boolean(activeCompetitionId),
  });

  const activeContestantId =
    contestantsQuery.data?.items.some((item) => item.id === selectedContestantId)
      ? selectedContestantId
      : contestantsQuery.data?.items[0]?.id ?? "";

  const selectedContestant =
    contestantsQuery.data?.items.find((item) => item.id === activeContestantId) ?? null;

  const actionsQuery = useQuery({
    queryKey: [
      "moderation",
      "actions",
      activeCompetitionId,
      activeContestantId,
      actionFilter,
      actionsSkip,
      actionsTake,
    ],
    queryFn: () =>
      moderationApi.listActions({
        competitionId: activeCompetitionId || undefined,
        contestantId: activeContestantId || undefined,
        action: actionFilter || undefined,
        skip: actionsSkip,
        take: actionsTake,
      }),
    enabled: canAccess && Boolean(activeCompetitionId),
  });

  const refreshModeration = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["contestants", activeCompetitionId] }),
      queryClient.invalidateQueries({ queryKey: ["moderation", "actions"] }),
      queryClient.invalidateQueries({ queryKey: ["competitions", "detail", activeCompetitionId] }),
    ]);
  };

  const moderateMutation = useMutation({
    mutationFn: async (action: "disqualify" | "reinstate" | "archive") => {
      if (!selectedContestant) {
        throw new Error("Select a contestant first.");
      }

      const details = safeParseDetails(detailsJson);
      const payload = {
        reason: reason || undefined,
        details,
      };

      if (action === "disqualify") {
        return moderationApi.disqualifyContestant(selectedContestant.id, payload);
      }

      if (action === "reinstate") {
        return moderationApi.reinstateContestant(selectedContestant.id, payload);
      }

      return moderationApi.archiveContestant(selectedContestant.id, payload);
    },
    onSuccess(_, action) {
      setStatusMessage(
        action === "disqualify"
          ? "Contestant disqualified."
          : action === "reinstate"
            ? "Contestant reinstated."
            : "Contestant archived.",
      );
      void refreshModeration();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Moderation action failed.",
      );
    },
  });

  if (!canAccess) {
    return <NoPermission />;
  }

  const contestants = contestantsQuery.data?.items ?? [];
  const actionItems = actionsQuery.data?.items ?? [];
  const approvedCount = contestants.filter((item) => item.status === "APPROVED").length;
  const flaggedCount = contestants.filter(
    (item) => item.status === "DISQUALIFIED" || item.status === "ARCHIVED",
  ).length;

  const runModeration = (action: "disqualify" | "reinstate" | "archive") => {
    if (!selectedContestant) {
      return;
    }

    const confirmed = window.confirm(
      `${
        action === "disqualify"
          ? "Disqualify"
          : action === "reinstate"
            ? "Reinstate"
            : "Archive"
      } ${selectedContestant.displayName}?`,
    );

    if (!confirmed) {
      return;
    }

    moderateMutation.mutate(action);
  };

  return (
    <div className="space-y-6" data-testid="moderation-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}
      {competitionsQuery.error || competitionQuery.error ? (
        <div className="rounded-[24px] bg-[#F8ECE8] px-5 py-4 text-sm text-[#8A3B2E]">
          The moderation workspace could not load the selected competition context. Try changing competitions or refreshing the page.
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Global moderation"
        title="Review contestant risk and status changes from one place."
        description="This surface lets moderators move across competitions, inspect contestant posture, and record disqualifications, reinstatements, and archives without drilling into each studio."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <ShieldAlert className="h-3.5 w-3.5" />
            Moderation center
          </div>
        }
        actions={
          <>
            <Link href={activeCompetitionId ? `/dashboard/competitions/${activeCompetitionId}` : "#"}>
              <Button variant="secondary" disabled={!activeCompetitionId}>
                Studio
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={activeCompetitionId ? `/dashboard/competitions/${activeCompetitionId}/control` : "#"}>
              <Button variant="secondary" disabled={!activeCompetitionId}>
                Control room
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </>
        }
        aside={
          <>
            <Select
              value={activeCompetitionId}
              onChange={(event) => setSelectedCompetitionId(event.target.value)}
            >
              {competitionsQuery.data?.items.map((competition) => (
                <option key={competition.id} value={competition.id}>
                  {competition.title}
                </option>
              ))}
            </Select>
            <div className="rounded-[22px] bg-[#F4F2E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                Selected competition
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {competitionQuery.data?.title || "Choose a competition"}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                {competitionQuery.data ? (
                  <StatusBadge value={competitionQuery.data.status} />
                ) : null}
                <span>{competitionQuery.data?.timezone || "--"}</span>
              </div>
            </div>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <WorkspaceStatCard
          label="Contestants in view"
          value={contestantsQuery.data?.count ?? 0}
          hint="Filtered by the active moderation view"
        />
        <WorkspaceStatCard
          label="Approved now"
          value={approvedCount}
          hint="Contestants currently safe for public display"
        />
        <WorkspaceStatCard
          label="Restricted now"
          value={flaggedCount}
          hint="Disqualified or archived contestants in this view"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          { value: "queue", label: "Queue" },
          { value: "actions", label: "Actions" },
          { value: "history", label: "History" },
        ]}
      />

      {activeTab === "queue" ? (
        <Panel className="rounded-[30px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Contestant queue
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Review contestants across the selected competition
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px]">
            <Input
              value={contestantSearch}
              onChange={(event) => {
                setContestantSearch(event.target.value);
                setContestantsSkip(0);
              }}
              placeholder="Search by name, email, or display name..."
            />
            <Select
              value={contestantStatus}
              onChange={(event) => {
                setContestantStatus(event.target.value);
                setContestantsSkip(0);
              }}
            >
              <option value="">All statuses</option>
              {[
                "PENDING_REVIEW",
                "APPROVED",
                "REJECTED",
                "DISQUALIFIED",
                "ARCHIVED",
              ].map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </div>

          <div className="mt-6 space-y-4">
            {contestantsQuery.isLoading ? (
              <div className="text-sm text-slate-500">Loading contestants...</div>
            ) : contestantsQuery.error ? (
              <EmptyState
                title="Contestants could not be loaded"
                description="Try refreshing the competition filter or checking the backend connection."
              />
            ) : contestants.length ? (
              contestants.map((contestant) => (
                <button
                  key={contestant.id}
                  type="button"
                  onClick={() => setSelectedContestantId(contestant.id)}
                  className={`grid w-full gap-4 rounded-[24px] border px-4 py-4 text-left transition md:grid-cols-[minmax(0,1fr)_auto] ${
                    activeContestantId === contestant.id
                      ? "border-[#5F673D]/24 bg-[#F4F2E8]"
                      : "border-black/6 bg-white hover:border-[#5F673D]/18"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                        {contestant.displayName}
                      </div>
                      <StatusBadge value={contestant.status} />
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {contestant.categoryName || "No category"} ·{" "}
                      {contestant.email || contestant.fullName}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      Updated {formatDate(contestant.updatedAt)}
                    </div>
                  </div>
                  <div className="text-sm text-slate-500">
                    {contestant.totalVotesCached} votes
                  </div>
                </button>
              ))
            ) : (
              <EmptyState
                title="No contestants in this moderation view"
                description="Adjust the status filter or search for another contestant."
              />
              )}
            </div>

            <div className="mt-6">
              <PaginationControls
                count={contestantsQuery.data?.count ?? 0}
                skip={contestantsSkip}
                take={contestantsTake}
                onPageChange={setContestantsSkip}
                onPageSizeChange={(nextTake) => {
                  setContestantsTake(nextTake);
                  setContestantsSkip(0);
                }}
                itemLabel="contestants"
              />
            </div>
        </Panel>
      ) : null}

      {activeTab === "actions" ? (
        <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Action desk
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Apply moderation decisions
            </h2>

            {selectedContestant ? (
              <div className="mt-6 grid gap-4">
                <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                  <div className="text-sm text-slate-500">Selected contestant</div>
                  <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                    {selectedContestant.displayName}
                  </div>
                  <div className="mt-1 text-sm text-slate-600">
                    {selectedContestant.id}
                  </div>
                </div>

                <Textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Why is this action being taken?"
                />
                <Textarea
                  value={detailsJson}
                  onChange={(event) => setDetailsJson(event.target.value)}
                  placeholder='Optional JSON details, for example {"source":"manual-review"}'
                />

                <div className="grid gap-3 sm:grid-cols-3">
                  <Button
                    variant="danger"
                    onClick={() => runModeration("disqualify")}
                    disabled={moderateMutation.isPending}
                  >
                    Disqualify
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => runModeration("reinstate")}
                    disabled={moderateMutation.isPending}
                  >
                    Reinstate
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => runModeration("archive")}
                    disabled={moderateMutation.isPending}
                  >
                    Archive
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <EmptyState
                  title="Select a contestant"
                  description="Pick a contestant from the queue to apply a moderation decision."
                />
              </div>
            )}
          </Panel>
      ) : null}

      {activeTab === "history" ? (
        <Panel className="rounded-[30px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Moderation history
                </div>
                <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Recent recorded actions
                </h2>
              </div>
              <div className="w-full max-w-[220px]">
                <Select
                  value={actionFilter}
                  onChange={(event) => {
                    setActionFilter(event.target.value);
                    setActionsSkip(0);
                  }}
                >
                  <option value="">All actions</option>
                  <option value="contestant.disqualified">Disqualifications</option>
                  <option value="contestant.reinstated">Reinstatements</option>
                  <option value="contestant.archived">Archives</option>
                </Select>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {actionsQuery.isLoading ? (
                <div className="text-sm text-slate-500">Loading moderation history...</div>
              ) : actionsQuery.error ? (
                <EmptyState
                  title="Moderation history could not be loaded"
                  description="Try changing the selected competition or refreshing the page."
                />
              ) : actionItems.length ? (
                actionItems.map((action) => (
                  <div
                    key={action.id}
                    className="rounded-[22px] border border-black/6 px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="font-medium text-slate-950">{action.action}</div>
                      <div className="text-sm text-slate-500">
                        {formatDate(action.createdAt)}
                      </div>
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      Contestant {action.contestantId || "n/a"} · by{" "}
                      {action.performedById || "system"}
                    </div>
                    <div className="mt-2 text-sm leading-7 text-slate-600">
                      {action.reason || "No reason captured."}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No moderation actions yet"
                  description="Once actions are recorded for this competition, they will appear here."
                />
              )}
            </div>

            <div className="mt-6">
              <PaginationControls
                count={actionsQuery.data?.count ?? 0}
                skip={actionsSkip}
                take={actionsTake}
                onPageChange={setActionsSkip}
                onPageSizeChange={(nextTake) => {
                  setActionsTake(nextTake);
                  setActionsSkip(0);
                }}
                itemLabel="moderation actions"
              />
            </div>
          </Panel>
      ) : null}
    </div>
  );
}
