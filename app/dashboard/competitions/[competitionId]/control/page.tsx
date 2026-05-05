"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  BookOpenText,
  Gavel,
  ReceiptText,
  ShieldAlert,
} from "lucide-react";

import {
  adminApi,
  competitionsApi,
  fraudApi,
  insightsApi,
  judgingApi,
  lifecycleApi,
  moderationApi,
  notificationsApi,
  paymentsApi,
  contestantsApi,
  votingApi,
} from "@/lib/api";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
import { hasAnyPermission } from "@/lib/permissions";
import { NoPermission } from "@/components/shared/no-permission";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency, formatDate } from "@/lib/utils";

const CONTROL_ACCESS = [
  "COMPETITION_UPDATE",
  "SCORING_MANAGE",
  "FRAUD_REVIEW",
  "NOTIFICATION_MANAGE",
  "PAYMENT_MANAGE",
  "MODERATION_MANAGE",
  "AUDIT_LOG_READ",
];

export default function CompetitionControlPage() {
  const params = useParams<{ competitionId: string }>();
  const competitionId = params.competitionId;
  const session = useRequiredSession();
  const queryClient = useQueryClient();

  const canAccess = hasAnyPermission(session.permissions, CONTROL_ACCESS);
  const canScore = hasAnyPermission(session.permissions, ["SCORING_MANAGE", "JUDGE_ASSIGN"]);
  const canFraud = hasAnyPermission(session.permissions, ["FRAUD_REVIEW"]);
  const canNotify = hasAnyPermission(session.permissions, ["NOTIFICATION_MANAGE"]);
  const canPayments = hasAnyPermission(session.permissions, ["PAYMENT_MANAGE"]);
  const canModerate = hasAnyPermission(session.permissions, ["MODERATION_MANAGE"]);
  const canAudit = hasAnyPermission(session.permissions, ["AUDIT_LOG_READ"]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);

  const [criterionName, setCriterionName] = useState("");
  const [criterionCategoryId, setCriterionCategoryId] = useState("");
  const [criterionMaxScore, setCriterionMaxScore] = useState("10.00");
  const [criterionWeight, setCriterionWeight] = useState("1.00");

  const [judgeUserId, setJudgeUserId] = useState("");
  const [judgeCategoryId, setJudgeCategoryId] = useState("");

  const [manualFlagTitle, setManualFlagTitle] = useState("");
  const [manualFlagType, setManualFlagType] = useState("MANUAL_REVIEW");
  const [manualFlagSeverity, setManualFlagSeverity] = useState("MEDIUM");
  const [manualFlagVoteId, setManualFlagVoteId] = useState("");
  const [manualFlagContestantId, setManualFlagContestantId] = useState("");
  const [manualFlagDescription, setManualFlagDescription] = useState("");

  const [moderationReason, setModerationReason] = useState(
    "Action recorded from the control room.",
  );

  const [broadcastChannel, setBroadcastChannel] = useState("EMAIL");
  const [broadcastAudience, setBroadcastAudience] = useState("ALL_PARTICIPANTS");
  const [broadcastSubject, setBroadcastSubject] = useState("");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastBody, setBroadcastBody] = useState("");

  const [paymentReason, setPaymentReason] = useState("Manual control-room adjustment");
  const [voidReason, setVoidReason] = useState("Void requested from the control room");

  const competitionQuery = useQuery({
    queryKey: ["competitions", "detail", competitionId],
    queryFn: () => competitionsApi.get(competitionId),
    enabled: canAccess,
  });

  const overviewQuery = useQuery({
    queryKey: ["insights", competitionId, "overview"],
    queryFn: () => insightsApi.overview(competitionId),
    enabled: canAccess,
  });

  const funnelQuery = useQuery({
    queryKey: ["insights", competitionId, "funnel"],
    queryFn: () => insightsApi.funnel(competitionId),
    enabled: canAccess,
  });

  const criteriaQuery = useQuery({
    queryKey: ["judging", "criteria", competitionId],
    queryFn: () => judgingApi.criteria.list(competitionId),
    enabled: canScore,
  });

  const assignmentsQuery = useQuery({
    queryKey: ["judging", "assignments", competitionId],
    queryFn: () => judgingApi.assignments.list(competitionId, { take: 20 }),
    enabled: canScore,
  });

  const scoreCardsQuery = useQuery({
    queryKey: ["judging", "scorecards", competitionId],
    queryFn: () => judgingApi.listCompetitionScoreCards(competitionId, { take: 20 }),
    enabled: canScore,
  });

  const votesQuery = useQuery({
    queryKey: ["votes", competitionId, "manage"],
    queryFn: () => votingApi.listManageableVotes(competitionId, { take: 12 }),
    enabled: canFraud,
  });

  const fraudFlagsQuery = useQuery({
    queryKey: ["fraud", competitionId, "flags"],
    queryFn: () => fraudApi.listCompetitionFlags(competitionId, { take: 20 }),
    enabled: canFraud,
  });

  const contestantsQuery = useQuery({
    queryKey: ["contestants", competitionId, "manage"],
    queryFn: () => contestantsApi.listManageable(competitionId, { take: 20 }),
    enabled: canModerate,
  });

  const moderationActionsQuery = useQuery({
    queryKey: ["moderation", competitionId, "actions"],
    queryFn: () => moderationApi.listActions({ competitionId, take: 20 }),
    enabled: canModerate,
  });

  const transactionsQuery = useQuery({
    queryKey: ["payments", competitionId, "manage"],
    queryFn: () => paymentsApi.competitionTransactions(competitionId, { take: 20 }),
    enabled: canPayments,
  });

  const notificationsQuery = useQuery({
    queryKey: ["notifications", "competition", competitionId],
    queryFn: () => notificationsApi.listCompetition(competitionId, { take: 20 }),
    enabled: canNotify,
  });

  const lifecyclePreviewQuery = useQuery({
    queryKey: ["lifecycle", competitionId, "preview"],
    queryFn: () => lifecycleApi.previewCompetition(competitionId),
    enabled: canAccess,
  });

  const auditLogsQuery = useQuery({
    queryKey: ["admin", "audit-logs", competitionId],
    queryFn: () => adminApi.listCompetitionAuditLogs(competitionId, { take: 20 }),
    enabled: canAudit,
  });

  const refreshControlRoom = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["insights", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["judging", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["judging"] }),
      queryClient.invalidateQueries({ queryKey: ["fraud", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["votes", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["payments", competitionId] }),
      queryClient.invalidateQueries({
        queryKey: ["notifications", "competition", competitionId],
      }),
      queryClient.invalidateQueries({ queryKey: ["lifecycle", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["moderation", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["contestants", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["competitions", "detail", competitionId] }),
    ]);
  };

  const createCriterionMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      judgingApi.criteria.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Scoring criterion created.");
      setCriterionName("");
      await refreshControlRoom();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create the criterion.",
      );
    },
  });

  const assignJudgeMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      judgingApi.assignments.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Judge assignment created.");
      setJudgeUserId("");
      await refreshControlRoom();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not assign the judge.",
      );
    },
  });

  const lockScoreCardMutation = useMutation({
    mutationFn: (scoreCardId: string) =>
      judgingApi.lockScoreCard(competitionId, scoreCardId),
    onSuccess: async () => {
      setStatusMessage("Scorecard locked.");
      await refreshControlRoom();
    },
  });

  const voidScoreCardMutation = useMutation({
    mutationFn: (scoreCardId: string) =>
      judgingApi.voidScoreCard(competitionId, scoreCardId, {
        reason: voidReason || undefined,
      }),
    onSuccess: async () => {
      setStatusMessage("Scorecard voided.");
      await refreshControlRoom();
    },
  });

  const createManualFlagMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      fraudApi.createManualFlag(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Manual fraud flag created.");
      setManualFlagTitle("");
      setManualFlagVoteId("");
      setManualFlagContestantId("");
      setManualFlagDescription("");
      await refreshControlRoom();
    },
  });

  const reviewFlagMutation = useMutation({
    mutationFn: ({
      flagId,
      reviewStatus,
    }: {
      flagId: string;
      reviewStatus: string;
    }) => fraudApi.reviewFlag(flagId, { reviewStatus }),
    onSuccess: async () => {
      setStatusMessage("Fraud flag reviewed.");
      await refreshControlRoom();
    },
  });

  const analyzeVoteMutation = useMutation({
    mutationFn: (voteId: string) => fraudApi.analyzeVote(competitionId, voteId),
    onSuccess(result) {
      setStatusMessage(`Fraud analysis queued as job ${result.jobId}.`);
    },
  });

  const paymentActionMutation = useMutation({
    mutationFn: async ({
      transactionId,
      action,
    }: {
      transactionId: string;
      action: "reconcile-paid" | "reconcile-failed" | "refund" | "chargeback";
    }): Promise<unknown> => {
      if (action === "reconcile-paid") {
        return paymentsApi.reconcile(transactionId, {
          action: "MARK_PAID",
          reason: paymentReason || undefined,
        });
      }

      if (action === "reconcile-failed") {
        return paymentsApi.reconcile(transactionId, {
          action: "MARK_FAILED",
          reason: paymentReason || undefined,
        });
      }

      if (action === "refund") {
        return paymentsApi.refund(transactionId, {
          reason: paymentReason || "Refunded from control room",
        });
      }

      return paymentsApi.chargeback(transactionId, {
        reason: paymentReason || "Chargeback recorded from control room",
      });
    },
    onSuccess: async () => {
      setStatusMessage("Payment action completed.");
      await refreshControlRoom();
    },
  });

  const recomputeLeaderboardMutation = useMutation({
    mutationFn: () => votingApi.recomputeLeaderboard(competitionId),
    onSuccess: async () => {
      setStatusMessage("Leaderboard recompute queued from the control room.");
      await refreshControlRoom();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not queue the leaderboard recompute.",
      );
    },
  });

  const broadcastMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      notificationsApi.broadcast(competitionId, payload),
    onSuccess: async (result) => {
      setStatusMessage(
        `Broadcast created ${result.createdCount} notifications and queued ${result.queuedCount}.`,
      );
      setBroadcastSubject("");
      setBroadcastTitle("");
      setBroadcastBody("");
      await refreshControlRoom();
    },
  });

  const runLifecycleMutation = useMutation({
    mutationFn: () => lifecycleApi.runCompetition(competitionId),
    onSuccess: async (result) => {
      setStatusMessage(`Lifecycle run changed ${result.changed} transition(s).`);
      await refreshControlRoom();
    },
  });

  const moderationMutation = useMutation({
    mutationFn: ({
      contestantId,
      action,
    }: {
      contestantId: string;
      action: "disqualify" | "reinstate" | "archive";
    }) => {
      if (action === "disqualify") {
        return moderationApi.disqualifyContestant(contestantId, {
          reason: moderationReason,
        });
      }

      if (action === "reinstate") {
        return moderationApi.reinstateContestant(contestantId, {
          reason: moderationReason,
        });
      }

      return moderationApi.archiveContestant(contestantId, {
        reason: moderationReason,
      });
    },
    onSuccess: async () => {
      setStatusMessage("Moderation action recorded.");
      await refreshControlRoom();
    },
  });

  if (!canAccess) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-6">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <Panel className="rounded-[30px] bg-[linear-gradient(135deg,rgba(95,103,61,0.95),rgba(184,140,42,0.88))] text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-white/80">
              <Link href={`/dashboard/competitions/${competitionId}`}>
                <Button variant="ghost" className="border border-white/16 text-white hover:bg-white/10">
                  <ArrowLeft className="h-4 w-4" />
                  Back to studio
                </Button>
              </Link>
              <Link href={`/competitions/${competitionId}`}>
                <Button
                  variant="ghost"
                  className="border border-white/16 text-white hover:bg-white/10"
                >
                  Open public page
                </Button>
              </Link>
              <Link href="/dashboard/analytics">
                <Button
                  variant="ghost"
                  className="border border-white/16 text-white hover:bg-white/10"
                >
                  Open analytics
                </Button>
              </Link>
            </div>
            <div className="mt-6 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/72">
              Competition control room
            </div>
            <h1 className="mt-3 text-4xl font-bold tracking-[-0.06em]">
              {competitionQuery.data?.title || "Competition"}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-white/80">
              Enterprise controls for judging, fraud, communications, moderation,
              payment recovery, lifecycle, and audit.
            </p>
          </div>
          {competitionQuery.data ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="ghost"
                className="border border-white/16 text-white hover:bg-white/10"
                onClick={() => recomputeLeaderboardMutation.mutate()}
                disabled={recomputeLeaderboardMutation.isPending}
              >
                {recomputeLeaderboardMutation.isPending
                  ? "Queueing leaderboard..."
                  : "Recompute leaderboard"}
              </Button>
              <StatusBadge
                value={competitionQuery.data.status}
                className="bg-white/14 text-white"
              />
            </div>
          ) : null}
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-[24px] bg-white/10 px-4 py-4">
            <div className="text-sm text-white/70">Total votes</div>
            <div className="mt-2 text-2xl font-bold">
              {overviewQuery.data?.votes.total ?? "--"}
            </div>
          </div>
          <div className="rounded-[24px] bg-white/10 px-4 py-4">
            <div className="text-sm text-white/70">Net revenue</div>
            <div className="mt-2 text-2xl font-bold">
              {formatCurrency(
                overviewQuery.data?.payments.netRevenue,
                competitionQuery.data?.currency || "USD",
              )}
            </div>
          </div>
          <div className="rounded-[24px] bg-white/10 px-4 py-4">
            <div className="text-sm text-white/70">Submitted scorecards</div>
            <div className="mt-2 text-2xl font-bold">
              {overviewQuery.data?.judging.submittedScorecards ?? "--"}
            </div>
          </div>
          <div className="rounded-[24px] bg-white/10 px-4 py-4">
            <div className="text-sm text-white/70">Approved registrations</div>
            <div className="mt-2 text-2xl font-bold">
              {funnelQuery.data?.registrationApproved ?? "--"}
            </div>
          </div>
        </div>
      </Panel>

      {canScore ? (
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <Gavel className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Scoring design
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Criteria and judge assignments
                </h2>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              <Input
                value={criterionName}
                onChange={(event) => setCriterionName(event.target.value)}
                placeholder="Stage presence"
              />
              <Select
                value={criterionCategoryId}
                onChange={(event) => setCriterionCategoryId(event.target.value)}
              >
                <option value="">All categories</option>
                {competitionQuery.data?.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  value={criterionMaxScore}
                  onChange={(event) => setCriterionMaxScore(event.target.value)}
                  placeholder="10.00"
                />
                <Input
                  value={criterionWeight}
                  onChange={(event) => setCriterionWeight(event.target.value)}
                  placeholder="1.00"
                />
              </div>
              <Button
                className="w-full justify-center"
                onClick={() =>
                  createCriterionMutation.mutate({
                    name: criterionName,
                    categoryId: criterionCategoryId || undefined,
                    maxScore: criterionMaxScore,
                    weight: criterionWeight,
                  })
                }
                disabled={createCriterionMutation.isPending || !criterionName}
              >
                Create criterion
              </Button>
            </div>

            <div className="mt-6 space-y-3">
              {criteriaQuery.data?.items.length ? (
                criteriaQuery.data.items.map((criterion) => (
                  <div
                    key={criterion.id}
                    className="rounded-[22px] border border-black/6 px-4 py-3"
                  >
                    <div className="font-medium text-slate-950">{criterion.name}</div>
                    <div className="mt-1 text-sm text-slate-500">
                      {criterion.categoryId || "All categories"} · max {criterion.maxScore}
                      {" · "}weight {criterion.weight}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No scoring criteria yet"
                  description="Create weighted criteria before judges begin scoring."
                />
              )}
            </div>

            <div className="mt-8 grid gap-4 border-t border-black/6 pt-6">
              <Input
                value={judgeUserId}
                onChange={(event) => setJudgeUserId(event.target.value)}
                placeholder="Judge user ID"
              />
              <Select
                value={judgeCategoryId}
                onChange={(event) => setJudgeCategoryId(event.target.value)}
              >
                <option value="">All categories</option>
                {competitionQuery.data?.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                className="w-full justify-center"
                onClick={() =>
                  assignJudgeMutation.mutate({
                    judgeUserId,
                    categoryId: judgeCategoryId || undefined,
                  })
                }
                disabled={assignJudgeMutation.isPending || !judgeUserId}
              >
                Assign judge
              </Button>
            </div>

            <div className="mt-6 space-y-3">
              {assignmentsQuery.data?.items.length ? (
                assignmentsQuery.data.items.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="rounded-[22px] border border-black/6 px-4 py-3"
                  >
                    <div className="font-medium text-slate-950">
                      {assignment.judgeName}
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      {assignment.judgeEmail || assignment.judgeUserId} ·{" "}
                      {assignment.categoryName || "All categories"}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No judge assignments"
                  description="Assign judge accounts by user ID to activate the judging workbench."
                />
              )}
            </div>
          </Panel>

          <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Scorecard review
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Lock or void submitted judging work
            </h2>

            <div className="mt-6 grid gap-4">
              <Input
                value={voidReason}
                onChange={(event) => setVoidReason(event.target.value)}
                placeholder="Void reason"
              />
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
                          onClick={() => lockScoreCardMutation.mutate(scoreCard.id)}
                        >
                          Lock
                        </Button>
                      ) : null}
                      <Button
                        variant="danger"
                        onClick={() => voidScoreCardMutation.mutate(scoreCard.id)}
                      >
                        Void
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No scorecards in review"
                  description="Once judges submit scorecards, they can be finalized from here."
                />
              )}
            </div>
          </Panel>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        {canFraud ? (
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Risk review
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Fraud analysis and flag queue
                </h2>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              <Input
                value={manualFlagTitle}
                onChange={(event) => setManualFlagTitle(event.target.value)}
                placeholder="Suspicious voting cluster"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={manualFlagType}
                  onChange={(event) => setManualFlagType(event.target.value)}
                >
                  {[
                    "MANUAL_REVIEW",
                    "DUPLICATE_IP",
                    "DUPLICATE_DEVICE",
                    "PAYMENT_RISK",
                    "SUSPICIOUS_VELOCITY",
                    "BULK_VOTING_PATTERN",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>
                <Select
                  value={manualFlagSeverity}
                  onChange={(event) => setManualFlagSeverity(event.target.value)}
                >
                  {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
              </div>
              <Input
                value={manualFlagVoteId}
                onChange={(event) => setManualFlagVoteId(event.target.value)}
                placeholder="Vote ID"
              />
              <Input
                value={manualFlagContestantId}
                onChange={(event) => setManualFlagContestantId(event.target.value)}
                placeholder="Contestant ID"
              />
              <Textarea
                value={manualFlagDescription}
                onChange={(event) => setManualFlagDescription(event.target.value)}
                placeholder="Describe why this needs investigation"
              />
              <Button
                className="w-full justify-center"
                onClick={() =>
                  createManualFlagMutation.mutate({
                    title: manualFlagTitle,
                    type: manualFlagType,
                    severity: manualFlagSeverity,
                    voteId: manualFlagVoteId || undefined,
                    contestantId: manualFlagContestantId || undefined,
                    description: manualFlagDescription || undefined,
                  })
                }
                disabled={createManualFlagMutation.isPending || !manualFlagTitle}
              >
                Create manual flag
              </Button>
            </div>

            <div className="mt-6 space-y-4">
              {fraudFlagsQuery.data?.items.length ? (
                fraudFlagsQuery.data.items.map((flag) => (
                  <div
                    key={flag.id}
                    className="grid gap-4 rounded-[24px] border border-black/6 px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge value={flag.reviewStatus} />
                      <div className="font-medium text-slate-950">{flag.title}</div>
                    </div>
                    <div className="text-sm text-slate-500">
                      {flag.type.replaceAll("_", " ")} · {flag.severity} ·{" "}
                      {formatDate(flag.createdAt)}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {["UNDER_REVIEW", "CONFIRMED", "DISMISSED", "RESOLVED"].map(
                        (status) => (
                          <Button
                            key={status}
                            variant={status === "CONFIRMED" ? "secondary" : "ghost"}
                            onClick={() =>
                              reviewFlagMutation.mutate({
                                flagId: flag.id,
                                reviewStatus: status,
                              })
                            }
                          >
                            {status.replaceAll("_", " ")}
                          </Button>
                        ),
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No fraud flags yet"
                  description="Automated detections and manual investigations will appear here."
                />
              )}
            </div>

            <div className="mt-8 border-t border-black/6 pt-6">
              <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                Recent votes ready for deeper analysis
              </div>
              <div className="mt-4 space-y-3">
                {votesQuery.data?.items.length ? (
                  votesQuery.data.items.slice(0, 6).map((vote) => (
                    <div
                      key={vote.id}
                      className="grid gap-3 rounded-[22px] bg-[#F4F2E8] px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto]"
                    >
                      <div>
                        <div className="font-medium text-slate-950">
                          {vote.contestantName}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {vote.type} · {vote.status} · qty {vote.quantity}
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => analyzeVoteMutation.mutate(vote.id)}
                      >
                        Analyze
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-slate-500">No votes available.</div>
                )}
              </div>
            </div>
          </Panel>
        ) : null}

        {canPayments ? (
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <ReceiptText className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Revenue operations
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Reconcile, refund, and charge back
                </h2>
              </div>
            </div>

            <Input
              className="mt-6"
              value={paymentReason}
              onChange={(event) => setPaymentReason(event.target.value)}
              placeholder="Reason for payment action"
            />

            <div className="mt-6 space-y-4">
              {transactionsQuery.data?.items.length ? (
                transactionsQuery.data.items.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="grid gap-4 rounded-[24px] border border-black/6 px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                        {formatCurrency(
                          transaction.amount,
                          transaction.currency,
                        )}
                      </div>
                      <StatusBadge value={transaction.status} />
                    </div>
                    <div className="text-sm text-slate-500">
                      {transaction.provider} · {transaction.buyerEmail || transaction.id}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          paymentActionMutation.mutate({
                            transactionId: transaction.id,
                            action: "reconcile-paid",
                          })
                        }
                      >
                        Mark paid
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          paymentActionMutation.mutate({
                            transactionId: transaction.id,
                            action: "reconcile-failed",
                          })
                        }
                      >
                        Mark failed
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          paymentActionMutation.mutate({
                            transactionId: transaction.id,
                            action: "refund",
                          })
                        }
                      >
                        Refund
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() =>
                          paymentActionMutation.mutate({
                            transactionId: transaction.id,
                            action: "chargeback",
                          })
                        }
                      >
                        Chargeback
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No transactions in scope"
                  description="Payment transactions for this competition will be available here."
                />
              )}
            </div>
          </Panel>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {canNotify ? (
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <BellRing className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Communications
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Broadcast and queue review
                </h2>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              <Select
                value={broadcastChannel}
                onChange={(event) => setBroadcastChannel(event.target.value)}
              >
                {["EMAIL", "SMS", "PUSH", "IN_APP", "WEBHOOK"].map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
              <Select
                value={broadcastAudience}
                onChange={(event) => setBroadcastAudience(event.target.value)}
              >
                {[
                  "ALL_PARTICIPANTS",
                  "CONTESTANTS",
                  "JUDGES",
                  "VOTERS",
                  "ORGANIZATION_MEMBERS",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
              <Input
                value={broadcastSubject}
                onChange={(event) => setBroadcastSubject(event.target.value)}
                placeholder="Subject"
              />
              <Input
                value={broadcastTitle}
                onChange={(event) => setBroadcastTitle(event.target.value)}
                placeholder="Title"
              />
              <Textarea
                value={broadcastBody}
                onChange={(event) => setBroadcastBody(event.target.value)}
                placeholder="Broadcast message"
              />
              <Button
                className="w-full justify-center"
                onClick={() =>
                  broadcastMutation.mutate({
                    channel: broadcastChannel,
                    audience: broadcastAudience,
                    subject: broadcastSubject || undefined,
                    title: broadcastTitle || undefined,
                    body: broadcastBody,
                  })
                }
                disabled={broadcastMutation.isPending || !broadcastBody}
              >
                Queue broadcast
              </Button>
            </div>

            <div className="mt-6 space-y-3">
              {notificationsQuery.data?.items.length ? (
                notificationsQuery.data.items.map((notification) => (
                  <div
                    key={notification.id}
                    className="rounded-[22px] border border-black/6 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge value={notification.status} />
                      <div className="font-medium text-slate-950">
                        {notification.title || notification.subject || "Notification"}
                      </div>
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {notification.channel} · {formatDate(notification.createdAt)}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No competition notifications"
                  description="Queued notifications and broadcasts will appear here."
                />
              )}
            </div>
          </Panel>
        ) : null}

        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <BookOpenText className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Lifecycle and audit
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Publish-state automation and compliance
              </h2>
            </div>
          </div>

          <div className="mt-6 rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm leading-7 text-slate-600">
            {lifecyclePreviewQuery.data?.items.length ? (
              lifecyclePreviewQuery.data.items.map((item) => (
                <div key={`${item.competitionId}-${item.toStatus}`}>
                  {item.fromStatus} to {item.toStatus}: {item.reason}
                </div>
              ))
            ) : (
              <div>No pending lifecycle transition preview is available.</div>
            )}
          </div>

          <Button
            className="mt-6 w-full justify-center"
            onClick={() => runLifecycleMutation.mutate()}
            disabled={runLifecycleMutation.isPending}
          >
            Run competition lifecycle now
          </Button>

          {canAudit ? (
            <div className="mt-6 space-y-3">
              {auditLogsQuery.data?.items.length ? (
                auditLogsQuery.data.items.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-[22px] border border-black/6 px-4 py-3"
                  >
                    <div className="font-medium text-slate-950">{log.action}</div>
                    <div className="mt-1 text-sm text-slate-500">
                      {log.entityType} · {formatDate(log.createdAt)}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No audit logs in scope"
                  description="Workflow decisions and queue activity will show here."
                />
              )}
            </div>
          ) : null}
        </Panel>
      </div>

      {canModerate ? (
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Contestant moderation
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Disqualify, reinstate, or archive
                </h2>
              </div>
            </div>

            <Textarea
              className="mt-6"
              value={moderationReason}
              onChange={(event) => setModerationReason(event.target.value)}
              placeholder="Reason for moderation action"
            />

            <div className="mt-6 space-y-4">
              {contestantsQuery.data?.items.length ? (
                contestantsQuery.data.items.map((contestant) => (
                  <div
                    key={contestant.id}
                    className="grid gap-4 rounded-[24px] border border-black/6 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                          {contestant.displayName}
                        </div>
                        <StatusBadge value={contestant.status} />
                      </div>
                      <div className="mt-2 text-sm text-slate-500">
                        {contestant.categoryName || "Contestant"} ·{" "}
                        {contestant.totalVotesCached} votes
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="danger"
                        onClick={() =>
                          moderationMutation.mutate({
                            contestantId: contestant.id,
                            action: "disqualify",
                          })
                        }
                      >
                        Disqualify
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          moderationMutation.mutate({
                            contestantId: contestant.id,
                            action: "reinstate",
                          })
                        }
                      >
                        Reinstate
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          moderationMutation.mutate({
                            contestantId: contestant.id,
                            action: "archive",
                          })
                        }
                      >
                        Archive
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No contestants available"
                  description="Contestants in this competition will be controllable from here."
                />
              )}
            </div>
          </Panel>

          <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Moderation history
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Recorded actions
            </h2>

            <div className="mt-6 space-y-3">
              {moderationActionsQuery.data?.items.length ? (
                moderationActionsQuery.data.items.map((action) => (
                  <div
                    key={action.id}
                    className="rounded-[22px] border border-black/6 px-4 py-3"
                  >
                    <div className="font-medium text-slate-950">{action.action}</div>
                    <div className="mt-1 text-sm text-slate-500">
                      {action.contestantId || "No contestant"} ·{" "}
                      {formatDate(action.createdAt)}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No moderation history"
                  description="Moderation decisions will be logged here as they happen."
                />
              )}
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
