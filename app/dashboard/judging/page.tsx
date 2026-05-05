"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Gavel, Radio, Trophy } from "lucide-react";

import { competitionsApi, judgingApi } from "@/lib/api";
import { useCompetitionStream } from "@/hooks/use-competition-stream";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
import { hasAnyPermission } from "@/lib/permissions";
import { LiveStatusPanel } from "@/components/shared/live-status-panel";
import { NoPermission } from "@/components/shared/no-permission";
import { WorkspaceHero } from "@/components/shared/workspace-hero";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { formatDate } from "@/lib/utils";

const JUDGING_ACCESS = [
  "JUDGE_ASSIGNMENT_READ_SELF",
  "JUDGE_SCORECARD_SUBMIT_SELF",
  "JUDGE_ASSIGN",
  "SCORING_MANAGE",
];

export default function JudgingPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();

  const canAccess = hasAnyPermission(session.permissions, JUDGING_ACCESS);
  const canJudge = hasAnyPermission(session.permissions, [
    "JUDGE_ASSIGNMENT_READ_SELF",
    "JUDGE_SCORECARD_SUBMIT_SELF",
  ]);
  const canManage = hasAnyPermission(session.permissions, [
    "JUDGE_ASSIGN",
    "SCORING_MANAGE",
  ]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);
  const [activeTab, setActiveTab] = useState(
    canJudge ? "workbench" : "review",
  );
  const [assignmentsSkip, setAssignmentsSkip] = useState(0);
  const [assignmentsTake, setAssignmentsTake] = useState(10);
  const [scoreCardStatusFilter, setScoreCardStatusFilter] = useState("");
  const [scoreCardsSkip, setScoreCardsSkip] = useState(0);
  const [scoreCardsTake, setScoreCardsTake] = useState(12);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [selectedContestantId, setSelectedContestantId] = useState("");
  const [commentOverride, setCommentOverride] = useState("");
  const [scoreOverrides, setScoreOverrides] = useState<Record<string, string>>({});
  const [scoreCommentOverrides, setScoreCommentOverrides] = useState<
    Record<string, string>
  >({});
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [voidReason, setVoidReason] = useState("");

  const myAssignmentsQuery = useQuery({
    queryKey: ["judging", "assignments", "me", assignmentsSkip, assignmentsTake],
    queryFn: () =>
      judgingApi.myAssignments({ skip: assignmentsSkip, take: assignmentsTake }),
    enabled: canJudge,
  });

  const activeAssignmentId =
    myAssignmentsQuery.data?.items.some((item) => item.id === selectedAssignmentId)
      ? selectedAssignmentId
      : myAssignmentsQuery.data?.items[0]?.id ?? "";

  const workbenchQuery = useQuery({
    queryKey: ["judging", "workbench", activeAssignmentId],
    queryFn: () => judgingApi.getWorkbench(activeAssignmentId),
    enabled: canJudge && Boolean(activeAssignmentId),
  });

  const activeContestantId =
    workbenchQuery.data?.contestants.some(
      (contestant) => contestant.contestantId === selectedContestantId,
    )
      ? selectedContestantId
      : workbenchQuery.data?.contestants[0]?.contestantId ?? "";

  const activeContestant =
    workbenchQuery.data?.contestants.find(
      (contestant) => contestant.contestantId === activeContestantId,
    ) ?? null;

  const activeScoreCardId = activeContestant?.scoreCardId || "";

  const scoreCardQuery = useQuery({
    queryKey: ["judging", "scorecard", activeScoreCardId],
    queryFn: () => judgingApi.getScoreCard(activeScoreCardId),
    enabled: Boolean(activeScoreCardId),
  });

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "judging-manageable"],
    queryFn: () => competitionsApi.listManageable({ take: 50 }),
    enabled: canManage,
  });

  const activeCompetitionId =
    competitionsQuery.data?.items.some((item) => item.id === selectedCompetitionId)
      ? selectedCompetitionId
      : competitionsQuery.data?.items[0]?.id ??
        myAssignmentsQuery.data?.items[0]?.competitionId ??
        "";

  const scoreCardsQuery = useQuery({
    queryKey: [
      "judging",
      "scorecards",
      activeCompetitionId,
      scoreCardStatusFilter,
      scoreCardsSkip,
      scoreCardsTake,
    ],
    queryFn: () =>
      judgingApi.listCompetitionScoreCards(activeCompetitionId, {
        status: scoreCardStatusFilter || undefined,
        skip: scoreCardsSkip,
        take: scoreCardsTake,
      }),
    enabled: canManage && Boolean(activeCompetitionId),
  });

  const saveDraftMutation = useMutation({
    mutationFn: ({
      assignmentId,
      contestantId,
      payload,
    }: {
      assignmentId: string;
      contestantId: string;
      payload: {
        contestantId: string;
        comments?: string;
        items: Array<{ criterionId: string; rawScore: string; comment?: string }>;
      };
    }) => judgingApi.saveDraft(assignmentId, contestantId, payload),
    onSuccess() {
      setStatusMessage("Scorecard draft saved.");
      void queryClient.invalidateQueries({ queryKey: ["judging"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not save the draft scorecard.",
      );
    },
  });

  const submitMutation = useMutation({
    mutationFn: ({
      assignmentId,
      contestantId,
      payload,
    }: {
      assignmentId: string;
      contestantId: string;
      payload: {
        contestantId: string;
        comments?: string;
        items: Array<{ criterionId: string; rawScore: string; comment?: string }>;
      };
    }) => judgingApi.submit(assignmentId, contestantId, payload),
    onSuccess() {
      setStatusMessage("Scorecard submitted.");
      void queryClient.invalidateQueries({ queryKey: ["judging"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not submit the scorecard.",
      );
    },
  });

  const lockScoreCardMutation = useMutation({
    mutationFn: ({
      competitionId,
      scoreCardId,
    }: {
      competitionId: string;
      scoreCardId: string;
    }) => judgingApi.lockScoreCard(competitionId, scoreCardId),
    onSuccess() {
      setStatusMessage("Scorecard locked.");
      void queryClient.invalidateQueries({ queryKey: ["judging"] });
    },
  });

  const voidScoreCardMutation = useMutation({
    mutationFn: ({
      competitionId,
      scoreCardId,
      reason,
    }: {
      competitionId: string;
      scoreCardId: string;
      reason?: string;
    }) => judgingApi.voidScoreCard(competitionId, scoreCardId, { reason }),
    onSuccess() {
      setStatusMessage("Scorecard voided.");
      setVoidReason("");
      void queryClient.invalidateQueries({ queryKey: ["judging"] });
    },
  });

  const stream = useCompetitionStream(activeCompetitionId, Boolean(activeCompetitionId));

  if (!canAccess) {
    return <NoPermission />;
  }

  const currentComment = commentOverride || scoreCardQuery.data?.comments || "";
  const myAssignments = myAssignmentsQuery.data?.items ?? [];
  const scoreCards = scoreCardsQuery.data?.items ?? [];
  const submittedScoreCards = scoreCards.filter((item) => item.status === "SUBMITTED").length;
  const lockedScoreCards = scoreCards.filter((item) => item.status === "LOCKED").length;

  const buildPayload = () => ({
    contestantId: activeContestantId,
    comments: currentComment || undefined,
    items:
      workbenchQuery.data?.criteria.map((criterion) => {
        const existing = scoreCardQuery.data?.items.find(
          (item) => item.criterionId === criterion.id,
        );
        return {
          criterionId: criterion.id,
          rawScore:
            scoreOverrides[criterion.id] || existing?.rawScore || "0",
          comment:
            scoreCommentOverrides[criterion.id] || existing?.comment || undefined,
        };
      }) ?? [],
  });

  return (
    <div className="space-y-6" data-testid="judging-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Judging desk"
        title="Score each assignment with a clearer live view."
        description="Keep judging assignments, scorecards, and live competition signals in one calmer workspace."
        titleClassName="max-w-[14ch] text-[clamp(1.8rem,2.6vw,2.7rem)] leading-[0.98] tracking-[-0.055em]"
        descriptionClassName="max-w-xl text-[15px] leading-7"
        badges={
          <>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              <Gavel className="h-3.5 w-3.5" />
              Judging workflow
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F4F0E0] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6B6738]">
              <Radio className="h-3.5 w-3.5" />
              Live context
            </div>
          </>
        }
        aside={
          <>
            <LiveStatusPanel
              stream={stream}
              compact
              title="Realtime judging context"
              description="Track whether competition updates and leaderboard signals are still flowing while judges work."
            />

            {activeCompetitionId ? (
              <div className="rounded-[22px] bg-[#F3F1E8] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Active competition
                </div>
                <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                  {competitionsQuery.data?.items.find((item) => item.id === activeCompetitionId)?.title ||
                    "Selected competition"}
                </div>
                <div className="mt-2 text-sm text-slate-500">
                  {scoreCards.length} scorecards in manager scope
                </div>
              </div>
            ) : null}
          </>
        }
        children={
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                My assignments
              </div>
              <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                {myAssignments.length}
              </div>
              <div className="mt-1 text-sm text-slate-500">
                Active judging workbench items
              </div>
            </div>
            <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                Contestants
              </div>
              <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                {workbenchQuery.data?.contestants.length ?? 0}
              </div>
              <div className="mt-1 text-sm text-slate-500">
                In the selected assignment scope
              </div>
            </div>
            <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                Review state
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {submittedScoreCards}
                </span>
                <span className="text-sm text-slate-500">submitted</span>
              </div>
              <div className="mt-1 text-sm text-slate-500">
                {lockedScoreCards} locked and finalized
              </div>
            </div>
          </div>
        }
      />

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          ...(canJudge
            ? [
                {
                  value: "workbench",
                  label: "My workbench",
                  hint: "Assignments and scorecard drafting.",
                },
              ]
            : []),
          ...(canManage
            ? [
                {
                  value: "review",
                  label: "Scoring review",
                  hint: "Lock, void, and review submitted scorecards.",
                },
              ]
            : []),
        ]}
      />

      {canJudge && activeTab === "workbench" ? (
        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <Gavel className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  My assignments
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Judge workbench
                </h2>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {myAssignmentsQuery.data?.items.length ? (
                myAssignmentsQuery.data.items.map((assignment) => (
                  <button
                    key={assignment.id}
                    type="button"
                    onClick={() => {
                      setSelectedAssignmentId(assignment.id);
                      setSelectedContestantId("");
                      setCommentOverride("");
                      setScoreOverrides({});
                      setScoreCommentOverrides({});
                    }}
                    className={`w-full rounded-[24px] border px-4 py-4 text-left transition ${
                      activeAssignmentId === assignment.id
                        ? "border-[#5F673D]/24 bg-[#F4F2E8]"
                        : "border-black/6 bg-white hover:border-[#5F673D]/18"
                    }`}
                  >
                    <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                      {assignment.categoryName || "Competition-wide judging"}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {assignment.judgeName} · {assignment.judgeEmail || assignment.judgeUserId}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      Assigned {formatDate(assignment.assignedAt)}
                    </div>
                  </button>
                ))
              ) : (
                <EmptyState
                  title="No judging assignments"
                  description="Seed judge assignments or ask an organizer to assign this account to a competition."
                />
              )}
            </div>

            <div className="mt-6">
              <PaginationControls
                count={myAssignmentsQuery.data?.count ?? 0}
                skip={assignmentsSkip}
                take={assignmentsTake}
                onPageChange={setAssignmentsSkip}
                onPageSizeChange={(nextTake) => {
                  setAssignmentsTake(nextTake);
                  setAssignmentsSkip(0);
                }}
                itemLabel="assignments"
              />
            </div>
          </Panel>

          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <ClipboardCheck className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Scorecard editor
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {activeContestant
                    ? `Score ${activeContestant.contestantName}`
                    : "Open an assignment"}
                </h2>
              </div>
            </div>

            {workbenchQuery.data?.contestants.length ? (
              <>
                <div className="mt-6 flex flex-wrap gap-3">
                  {workbenchQuery.data.contestants.map((contestant) => (
                    <button
                      key={contestant.contestantId}
                      type="button"
                      onClick={() => {
                        setSelectedContestantId(contestant.contestantId);
                        setCommentOverride("");
                        setScoreOverrides({});
                        setScoreCommentOverrides({});
                      }}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                        activeContestantId === contestant.contestantId
                          ? "bg-[#5F673D] text-white"
                          : "bg-[#F4F2E8] text-slate-700"
                      }`}
                    >
                      {contestant.contestantName}
                    </button>
                  ))}
                </div>

                {activeContestant ? (
                  <div className="mt-6 grid gap-4">
                    <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-xl font-semibold tracking-[-0.04em] text-slate-950">
                          {activeContestant.contestantName}
                        </div>
                        {activeContestant.scoreStatus ? (
                          <StatusBadge value={activeContestant.scoreStatus} />
                        ) : null}
                      </div>
                      <div className="mt-2 text-sm text-slate-500">
                        {activeContestant.categoryName || "Contestant"} · weighted score{" "}
                        {activeContestant.weightedScore || "--"}
                      </div>
                    </div>

                    {workbenchQuery.data.criteria.map((criterion) => {
                      const existing = scoreCardQuery.data?.items.find(
                        (item) => item.criterionId === criterion.id,
                      );

                      return (
                        <div
                          key={criterion.id}
                          className="rounded-[24px] border border-black/6 px-4 py-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="font-medium text-slate-950">
                                {criterion.name}
                              </div>
                              <div className="mt-1 text-sm text-slate-500">
                                Max {criterion.maxScore} · weight {criterion.weight}
                              </div>
                            </div>
                            <Input
                              value={
                                scoreOverrides[criterion.id] ??
                                existing?.rawScore ??
                                ""
                              }
                              onChange={(event) =>
                                setScoreOverrides((current) => ({
                                  ...current,
                                  [criterion.id]: event.target.value,
                                }))
                              }
                              placeholder="0.00"
                              className="w-32"
                            />
                          </div>
                          <Textarea
                            value={
                              scoreCommentOverrides[criterion.id] ??
                              existing?.comment ??
                              ""
                            }
                            onChange={(event) =>
                              setScoreCommentOverrides((current) => ({
                                ...current,
                                [criterion.id]: event.target.value,
                              }))
                            }
                            placeholder="Optional judge note for this criterion"
                            className="mt-4"
                          />
                        </div>
                      );
                    })}

                    <Textarea
                      value={currentComment}
                      onChange={(event) => setCommentOverride(event.target.value)}
                      placeholder="Overall scorecard comments"
                    />

                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          saveDraftMutation.mutate({
                            assignmentId: activeAssignmentId,
                            contestantId: activeContestantId,
                            payload: buildPayload(),
                          })
                        }
                        disabled={
                          saveDraftMutation.isPending || !activeContestantId
                        }
                      >
                        Save draft
                      </Button>
                      <Button
                        onClick={() =>
                          submitMutation.mutate({
                            assignmentId: activeAssignmentId,
                            contestantId: activeContestantId,
                            payload: buildPayload(),
                          })
                        }
                        disabled={submitMutation.isPending || !activeContestantId}
                      >
                        Submit scorecard
                      </Button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="mt-6">
                <EmptyState
                  title="No contestants in this assignment"
                  description="Once contestants are routed into an assignment, the score editor will appear here."
                />
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {canManage && activeTab === "review" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Scoring review
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Manage competition scorecards
              </h2>
            </div>
          </div>

          <div className="mt-6 max-w-sm">
            <div className="grid gap-3">
              <Select
                value={activeCompetitionId}
                onChange={(event) => {
                  setSelectedCompetitionId(event.target.value);
                  setScoreCardsSkip(0);
                }}
              >
                {competitionsQuery.data?.items.map((competition) => (
                  <option key={competition.id} value={competition.id}>
                    {competition.title}
                  </option>
                ))}
              </Select>
              <Select
                value={scoreCardStatusFilter}
                onChange={(event) => {
                  setScoreCardStatusFilter(event.target.value);
                  setScoreCardsSkip(0);
                }}
              >
                <option value="">All scorecard statuses</option>
                {["DRAFT", "SUBMITTED", "LOCKED", "VOIDED"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {scoreCardsQuery.data?.items.length ? (
              scoreCardsQuery.data.items.map((scoreCard) => (
                <div
                  key={scoreCard.id}
                  className="grid gap-4 rounded-[24px] border border-black/6 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                        {scoreCard.contestantName}
                      </div>
                      <StatusBadge value={scoreCard.status} />
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      Weighted {scoreCard.weightedScore} · Submitted{" "}
                      {scoreCard.submittedAt ? formatDate(scoreCard.submittedAt) : "Not yet"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {scoreCard.status === "SUBMITTED" ? (
                      <Button
                        variant="secondary"
                        onClick={() =>
                          lockScoreCardMutation.mutate({
                            competitionId: activeCompetitionId,
                            scoreCardId: scoreCard.id,
                          })
                        }
                      >
                        Lock
                      </Button>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Input
                        value={voidReason}
                        onChange={(event) => setVoidReason(event.target.value)}
                        placeholder="Void reason"
                        className="w-40"
                      />
                      <Button
                        variant="danger"
                        onClick={() =>
                          voidScoreCardMutation.mutate({
                            competitionId: activeCompetitionId,
                            scoreCardId: scoreCard.id,
                            reason: voidReason || undefined,
                          })
                        }
                      >
                        Void
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No scorecards in review"
                description="Submitted scorecards will appear here once judges start working."
              />
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={scoreCardsQuery.data?.count ?? 0}
              skip={scoreCardsSkip}
              take={scoreCardsTake}
              onPageChange={setScoreCardsSkip}
              onPageSizeChange={(nextTake) => {
                setScoreCardsTake(nextTake);
                setScoreCardsSkip(0);
              }}
              itemLabel="scorecards"
            />
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
