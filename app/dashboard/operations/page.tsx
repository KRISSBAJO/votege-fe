"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  ReceiptText,
  SearchCheck,
  ShieldAlert,
} from "lucide-react";

import {
  adminApi,
  competitionsApi,
  fraudApi,
  insightsApi,
  paymentsApi,
  votingApi,
} from "@/lib/api";
import { useCompetitionStream } from "@/hooks/use-competition-stream";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
import { hasAnyPermission } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LiveStatusPanel } from "@/components/shared/live-status-panel";
import { NoPermission } from "@/components/shared/no-permission";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { WorkspaceHero } from "@/components/shared/workspace-hero";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency, formatDate } from "@/lib/utils";

const OPERATIONS_ACCESS = ["FRAUD_REVIEW", "PAYMENT_MANAGE", "AUDIT_LOG_READ"];

export default function OperationsPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();

  const canAccess = hasAnyPermission(session.permissions, OPERATIONS_ACCESS);
  const canFraud = hasAnyPermission(session.permissions, ["FRAUD_REVIEW"]);
  const canPayments = hasAnyPermission(session.permissions, ["PAYMENT_MANAGE"]);
  const canAudit = hasAnyPermission(session.permissions, ["AUDIT_LOG_READ"]);

  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [activeTab, setActiveTab] = useState(
    canFraud ? "fraud" : canPayments ? "payments" : "audit",
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);

  const [flagStatusFilter, setFlagStatusFilter] = useState("");
  const [flagSeverityFilter, setFlagSeverityFilter] = useState("");
  const [fraudSkip, setFraudSkip] = useState(0);
  const [fraudTake, setFraudTake] = useState(10);
  const [voteSearch, setVoteSearch] = useState("");
  const [voteStatusFilter, setVoteStatusFilter] = useState("");
  const [votesSkip, setVotesSkip] = useState(0);
  const [votesTake, setVotesTake] = useState(10);
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentProviderFilter, setPaymentProviderFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [paymentsSkip, setPaymentsSkip] = useState(0);
  const [paymentsTake, setPaymentsTake] = useState(10);
  const [auditSkip, setAuditSkip] = useState(0);
  const [auditTake, setAuditTake] = useState(10);

  const [reviewNotes, setReviewNotes] = useState("");
  const [voteReason, setVoteReason] = useState("Action issued from the operations desk");
  const [paymentReason, setPaymentReason] = useState(
    "Manual payment action issued from the operations desk",
  );
  const [manualFlagTitle, setManualFlagTitle] = useState("");
  const [manualFlagType, setManualFlagType] = useState("MANUAL_REVIEW");
  const [manualFlagSeverity, setManualFlagSeverity] = useState("MEDIUM");
  const [manualFlagVoteId, setManualFlagVoteId] = useState("");
  const [manualFlagContestantId, setManualFlagContestantId] = useState("");
  const [manualFlagDescription, setManualFlagDescription] = useState("");

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "operations-manageable"],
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
    enabled: Boolean(activeCompetitionId) && canAccess,
  });

  const overviewQuery = useQuery({
    queryKey: ["insights", activeCompetitionId, "overview"],
    queryFn: () => insightsApi.overview(activeCompetitionId),
    enabled: Boolean(activeCompetitionId) && canAccess,
  });

  const fraudFlagsQuery = useQuery({
    queryKey: [
      "fraud",
      activeCompetitionId,
      "operations",
      flagStatusFilter,
      flagSeverityFilter,
      fraudSkip,
      fraudTake,
    ],
    queryFn: () =>
      fraudApi.listCompetitionFlags(activeCompetitionId, {
        status: flagStatusFilter || undefined,
        severity: flagSeverityFilter || undefined,
        skip: fraudSkip,
        take: fraudTake,
      }),
    enabled: Boolean(activeCompetitionId) && canFraud,
  });

  const votesQuery = useQuery({
    queryKey: ["votes", activeCompetitionId, "operations", voteStatusFilter, voteSearch, votesSkip, votesTake],
    queryFn: () =>
      votingApi.listManageableVotes(activeCompetitionId, {
        status: voteStatusFilter || undefined,
        search: voteSearch || undefined,
        skip: votesSkip,
        take: votesTake,
      }),
    enabled: Boolean(activeCompetitionId) && canFraud,
  });

  const paymentsQuery = useQuery({
    queryKey: [
      "payments",
      activeCompetitionId,
      "operations",
      paymentStatusFilter,
      paymentProviderFilter,
      paymentSearch,
      paymentsSkip,
      paymentsTake,
    ],
    queryFn: () =>
      paymentsApi.competitionTransactions(activeCompetitionId, {
        status: paymentStatusFilter || undefined,
        provider: paymentProviderFilter || undefined,
        search: paymentSearch || undefined,
        skip: paymentsSkip,
        take: paymentsTake,
      }),
    enabled: Boolean(activeCompetitionId) && canPayments,
  });

  const auditLogsQuery = useQuery({
    queryKey: ["admin", "audit-logs", activeCompetitionId, "operations", auditSkip, auditTake],
    queryFn: () =>
      adminApi.listCompetitionAuditLogs(activeCompetitionId, {
        skip: auditSkip,
        take: auditTake,
      }),
    enabled: Boolean(activeCompetitionId) && canAudit,
  });

  const stream = useCompetitionStream(activeCompetitionId, Boolean(activeCompetitionId));

  const refreshOperations = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["fraud", activeCompetitionId] }),
      queryClient.invalidateQueries({ queryKey: ["votes", activeCompetitionId] }),
      queryClient.invalidateQueries({ queryKey: ["payments", activeCompetitionId] }),
      queryClient.invalidateQueries({ queryKey: ["insights", activeCompetitionId] }),
      queryClient.invalidateQueries({
        queryKey: ["admin", "audit-logs", activeCompetitionId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["competitions", "detail", activeCompetitionId],
      }),
    ]);
  };

  const reviewFlagMutation = useMutation({
    mutationFn: ({
      flagId,
      reviewStatus,
    }: {
      flagId: string;
      reviewStatus: string;
    }) => fraudApi.reviewFlag(flagId, { reviewStatus, notes: reviewNotes || undefined }),
    onSuccess() {
      setStatusMessage("Fraud flag review updated.");
      void refreshOperations();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not review the fraud flag.",
      );
    },
  });

  const analyzeVoteMutation = useMutation({
    mutationFn: (voteId: string) => fraudApi.analyzeVote(activeCompetitionId, voteId),
    onSuccess(result) {
      setStatusMessage(`Fraud analysis queued as job ${result.jobId}.`);
    },
  });

  const manualFlagMutation = useMutation({
    mutationFn: () =>
      fraudApi.createManualFlag(activeCompetitionId, {
        title: manualFlagTitle,
        type: manualFlagType,
        severity: manualFlagSeverity,
        voteId: manualFlagVoteId || undefined,
        contestantId: manualFlagContestantId || undefined,
        description: manualFlagDescription || undefined,
      }),
    onSuccess() {
      setStatusMessage("Manual fraud flag created.");
      setManualFlagTitle("");
      setManualFlagVoteId("");
      setManualFlagContestantId("");
      setManualFlagDescription("");
      void refreshOperations();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create the manual fraud flag.",
      );
    },
  });

  const voteActionMutation = useMutation({
    mutationFn: ({
      voteId,
      action,
    }: {
      voteId: string;
      action: "validate" | "flag" | "reverse";
    }) => {
      if (action === "validate") {
        return votingApi.validateVote(voteId, {});
      }

      if (action === "flag") {
        return votingApi.flagVote(voteId, { reason: voteReason || undefined });
      }

      return votingApi.reverseVote(voteId, {
        reason: voteReason || "Vote reversed from the operations desk",
      });
    },
    onSuccess() {
      setStatusMessage("Vote action completed.");
      void refreshOperations();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not complete the vote action.",
      );
    },
  });

  const paymentActionMutation = useMutation({
    mutationFn: async ({
      transactionId,
      action,
    }: {
      transactionId: string;
      action: "reconcile-paid" | "reconcile-failed" | "refund" | "chargeback";
    }) => {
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
          reason: paymentReason || "Refund recorded from the operations desk",
        });
      }

      return paymentsApi.chargeback(transactionId, {
        reason: paymentReason || "Chargeback recorded from the operations desk",
      });
    },
    onSuccess() {
      setStatusMessage("Payment action completed.");
      void refreshOperations();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not complete the payment action.",
      );
    },
  });

  if (!canAccess) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-6" data-testid="operations-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Operations desk"
        title="Manage fraud, votes, and payment recovery with less friction."
        description="Keep the selected competition healthy from one tighter operations workspace."
        titleClassName="max-w-[14ch] text-[clamp(1.9rem,2.8vw,3rem)] leading-[0.98] tracking-[-0.06em]"
        descriptionClassName="max-w-xl text-[15px] leading-7"
        badges={
          <>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              <ShieldAlert className="h-3.5 w-3.5" />
              Fraud and payment operations
            </div>
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                stream.connectionState === "live"
                  ? "bg-[#E7F2E5] text-[#365227]"
                  : stream.connectionState === "connecting"
                    ? "bg-[#F3EEDB] text-[#6B6738]"
                    : "bg-[#F6EAE7] text-[#8A3B2E]"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {stream.connectionState === "live"
                ? "Live stream connected"
                : stream.connectionState === "connecting"
                  ? "Connecting live stream"
                  : "Live stream offline"}
            </div>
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
                {competitionQuery.data ? <StatusBadge value={competitionQuery.data.status} /> : null}
                <span>{competitionQuery.data?.currency || "--"}</span>
                <span>·</span>
                <span>{competitionQuery.data?.timezone || "--"}</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href={activeCompetitionId ? `/dashboard/competitions/${activeCompetitionId}` : "#"}
              >
                <Button
                  variant="secondary"
                  className="w-full justify-center"
                  disabled={!activeCompetitionId}
                >
                  Studio
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link
                href={
                  activeCompetitionId
                    ? `/dashboard/competitions/${activeCompetitionId}/control`
                    : "#"
                }
              >
                <Button
                  variant="secondary"
                  className="w-full justify-center"
                  disabled={!activeCompetitionId}
                >
                  Control room
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <LiveStatusPanel
              stream={stream}
              compact
              title="Realtime operations feed"
              description="Fraud, vote, and payment actions will keep this desk current as live events arrive."
            />
          </>
        }
        children={
          overviewQuery.data ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Flagged votes
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {overviewQuery.data.votes.flagged}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {overviewQuery.data.votes.reversed} reversed
                </div>
              </div>
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Paid transactions
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {overviewQuery.data.payments.paidTransactions}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {overviewQuery.data.payments.chargebackTransactions} chargebacks
                </div>
              </div>
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Net revenue
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {formatCurrency(
                    overviewQuery.data.payments.netRevenue,
                    competitionQuery.data?.currency,
                  )}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {formatCurrency(
                    overviewQuery.data.payments.refundedRevenue,
                    competitionQuery.data?.currency,
                  )}{" "}
                  refunded
                </div>
              </div>
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Vote volume
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {overviewQuery.data.votes.total}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {overviewQuery.data.votes.sessions} sessions tracked
                </div>
              </div>
            </div>
          ) : null
        }
      />

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          ...(canFraud ? [{ value: "fraud", label: "Fraud" }] : []),
          ...(canFraud ? [{ value: "votes", label: "Votes" }] : []),
          ...(canPayments ? [{ value: "payments", label: "Payments" }] : []),
          ...(canAudit ? [{ value: "audit", label: "Audit" }] : []),
        ]}
      />

      {canFraud && (activeTab === "fraud" || activeTab === "votes") ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        {activeTab === "fraud" ? (
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <SearchCheck className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Fraud review
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Flag queue and manual escalation
                </h2>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Select
                value={flagStatusFilter}
                onChange={(event) => {
                  setFlagStatusFilter(event.target.value);
                  setFraudSkip(0);
                }}
              >
                <option value="">All review states</option>
                {["OPEN", "UNDER_REVIEW", "CONFIRMED", "DISMISSED", "RESOLVED"].map(
                  (value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ),
                )}
              </Select>
              <Select
                value={flagSeverityFilter}
                onChange={(event) => {
                  setFlagSeverityFilter(event.target.value);
                  setFraudSkip(0);
                }}
              >
                <option value="">All severities</option>
                {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
              <Input
                value={reviewNotes}
                onChange={(event) => setReviewNotes(event.target.value)}
                placeholder="Review note"
              />
              <Button
                variant="secondary"
                onClick={() => void refreshOperations()}
                disabled={!activeCompetitionId}
              >
                Refresh queue
              </Button>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-4">
                {fraudFlagsQuery.data?.items.length ? (
                  fraudFlagsQuery.data.items.map((flag) => (
                    <div
                      key={flag.id}
                      className="rounded-[24px] border border-black/6 px-4 py-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                            {flag.title}
                          </div>
                          <div className="mt-1 text-sm text-slate-500">
                            {flag.type.replaceAll("_", " ")} · {flag.severity} ·{" "}
                            {formatDate(flag.createdAt)}
                          </div>
                        </div>
                        <StatusBadge value={flag.reviewStatus} />
                      </div>

                      <div className="mt-3 text-sm leading-7 text-slate-600">
                        {flag.description || "No extra description for this fraud flag."}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {["UNDER_REVIEW", "CONFIRMED", "DISMISSED", "RESOLVED"].map(
                          (value) => (
                            <Button
                              key={value}
                              variant="secondary"
                              onClick={() =>
                                reviewFlagMutation.mutate({
                                  flagId: flag.id,
                                  reviewStatus: value,
                                })
                              }
                              disabled={reviewFlagMutation.isPending}
                            >
                              {value.replaceAll("_", " ")}
                            </Button>
                          ),
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    title="No fraud flags in scope"
                    description="Suspicious activity and manual review flags will appear here for the selected competition."
                  />
                )}
              </div>

              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                  Manual flag
                </div>
                <div className="mt-2 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                  Escalate a suspicious case
                </div>

                <div className="mt-4 grid gap-3">
                  <Input
                    value={manualFlagTitle}
                    onChange={(event) => setManualFlagTitle(event.target.value)}
                    placeholder="Manual review required"
                  />
                  <Select
                    value={manualFlagType}
                    onChange={(event) => setManualFlagType(event.target.value)}
                  >
                    {[
                      "MANUAL_REVIEW",
                      "PAYMENT_RISK",
                      "SUSPICIOUS_VELOCITY",
                      "RULE_VIOLATION",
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
                  <Input
                    value={manualFlagVoteId}
                    onChange={(event) => setManualFlagVoteId(event.target.value)}
                    placeholder="Vote ID (optional)"
                  />
                  <Input
                    value={manualFlagContestantId}
                    onChange={(event) => setManualFlagContestantId(event.target.value)}
                    placeholder="Contestant ID (optional)"
                  />
                  <Textarea
                    value={manualFlagDescription}
                    onChange={(event) => setManualFlagDescription(event.target.value)}
                    placeholder="Describe why this case needs manual fraud review."
                  />
                  <Button
                    onClick={() => manualFlagMutation.mutate()}
                    disabled={manualFlagMutation.isPending || !manualFlagTitle}
                  >
                    Create manual flag
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <PaginationControls
                count={fraudFlagsQuery.data?.count ?? 0}
                skip={fraudSkip}
                take={fraudTake}
                onPageChange={setFraudSkip}
                onPageSizeChange={(nextTake) => {
                  setFraudTake(nextTake);
                  setFraudSkip(0);
                }}
                itemLabel="fraud flags"
              />
            </div>
          </Panel>
        ) : null}

        {activeTab === "votes" ? (
          <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Vote intervention
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Analyze, validate, flag, or reverse votes
                </h2>
              </div>
            </div>

            <div className="mt-6 grid gap-3">
              <Input
                value={voteSearch}
                onChange={(event) => {
                  setVoteSearch(event.target.value);
                  setVotesSkip(0);
                }}
                placeholder="Search voter, contestant, email, or IP..."
              />
              <Select
                value={voteStatusFilter}
                onChange={(event) => {
                  setVoteStatusFilter(event.target.value);
                  setVotesSkip(0);
                }}
              >
                <option value="">All vote states</option>
                {["PENDING", "VALID", "FLAGGED", "REVERSED", "VOIDED", "REFUNDED"].map(
                  (value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ),
                )}
              </Select>
              <Textarea
                value={voteReason}
                onChange={(event) => setVoteReason(event.target.value)}
                placeholder="Reason used for flag or reverse actions"
              />
            </div>

            <div className="mt-6 space-y-4">
              {votesQuery.data?.items.length ? (
                votesQuery.data.items.map((vote) => (
                  <div
                    key={vote.id}
                    className="rounded-[24px] border border-black/6 px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                          {vote.contestantName}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {vote.type} · {vote.quantity} votes · {formatDate(vote.createdAt)}
                        </div>
                      </div>
                      <StatusBadge value={vote.status} />
                    </div>

                    <div className="mt-3 text-sm text-slate-500">
                      {vote.voterEmail || vote.voterPhone || vote.userId || "Anonymous voter"} ·{" "}
                      {vote.ipAddress || "No IP captured"}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => analyzeVoteMutation.mutate(vote.id)}
                      >
                        Analyze
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          voteActionMutation.mutate({
                            voteId: vote.id,
                            action: "validate",
                          })
                        }
                      >
                        Validate
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          voteActionMutation.mutate({
                            voteId: vote.id,
                            action: "flag",
                          })
                        }
                      >
                        Flag
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() =>
                          voteActionMutation.mutate({
                            voteId: vote.id,
                            action: "reverse",
                          })
                        }
                      >
                        Reverse
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No votes in queue"
                  description="Votes matching your current filter will appear here for intervention."
                />
              )}
            </div>

            <div className="mt-6">
              <PaginationControls
                count={votesQuery.data?.count ?? 0}
                skip={votesSkip}
                take={votesTake}
                onPageChange={setVotesSkip}
                onPageSizeChange={(nextTake) => {
                  setVotesTake(nextTake);
                  setVotesSkip(0);
                }}
                itemLabel="votes"
              />
            </div>
          </Panel>
        ) : null}
      </div>
      ) : null}

      {canPayments && activeTab === "payments" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <ReceiptText className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Payment recovery
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Reconcile, refund, and chargeback transactions
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-3 xl:grid-cols-[220px_minmax(0,1fr)_auto]">
            <Select
              value={paymentStatusFilter}
              onChange={(event) => {
                setPaymentStatusFilter(event.target.value);
                setPaymentsSkip(0);
              }}
            >
              <option value="">All payment states</option>
              {[
                "PENDING",
                "PROCESSING",
                "PAID",
                "FAILED",
                "CANCELLED",
                "REFUNDED",
                "PARTIALLY_REFUNDED",
                "CHARGEBACK",
              ].map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
            <Input
              value={paymentSearch}
              onChange={(event) => {
                setPaymentSearch(event.target.value);
                setPaymentsSkip(0);
              }}
              placeholder="Search buyer or reference..."
            />
            <Select
              value={paymentProviderFilter}
              onChange={(event) => {
                setPaymentProviderFilter(event.target.value);
                setPaymentsSkip(0);
              }}
            >
              <option value="">All providers</option>
              {["STRIPE", "PAYSTACK", "FLUTTERWAVE", "PAYPAL", "MANUAL"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
            <Textarea
              value={paymentReason}
              onChange={(event) => setPaymentReason(event.target.value)}
              placeholder="Reason used for reconciliation or recovery actions"
            />
            <Button variant="secondary" onClick={() => void refreshOperations()}>
              Refresh desk
            </Button>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {paymentsQuery.data?.items.length ? (
              paymentsQuery.data.items.map((transaction) => (
                <div
                  key={transaction.id}
                  className="rounded-[24px] border border-black/6 px-4 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                        {transaction.provider} ·{" "}
                        {transaction.purpose?.replaceAll("_", " ") || "Payment"}
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        {formatCurrency(transaction.amount, transaction.currency)} ·{" "}
                        {formatDate(transaction.createdAt)}
                      </div>
                    </div>
                    <StatusBadge value={transaction.status} />
                  </div>

                  <div className="mt-3 text-sm text-slate-500">
                    {transaction.buyerEmail ||
                      transaction.buyerPhone ||
                      transaction.buyerName ||
                      "No buyer identity captured"}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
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
                      variant="secondary"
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
                      variant="secondary"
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
              <div className="lg:col-span-2">
                <EmptyState
                  title="No transactions in scope"
                  description="Transactions for the selected competition will appear here for manual recovery and reconciliation."
                />
              </div>
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={paymentsQuery.data?.count ?? 0}
              skip={paymentsSkip}
              take={paymentsTake}
              onPageChange={setPaymentsSkip}
              onPageSizeChange={(nextTake) => {
                setPaymentsTake(nextTake);
                setPaymentsSkip(0);
              }}
              itemLabel="transactions"
            />
          </div>
        </Panel>
      ) : null}

      {canAudit && activeTab === "audit" ? (
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Audit trail
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Recent operations activity
          </h2>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {auditLogsQuery.data?.items.length ? (
              auditLogsQuery.data.items.map((log) => (
                <div
                  key={log.id}
                  className="rounded-[22px] border border-black/6 px-4 py-4"
                >
                  <div className="text-base font-semibold text-slate-950">
                    {log.action}
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {log.entityType} · {formatDate(log.createdAt)}
                  </div>
                </div>
              ))
            ) : (
              <div className="lg:col-span-2">
                <EmptyState
                  title="No audit activity in scope"
                  description="Fraud, vote, and payment actions taken in this competition will appear here."
                />
              </div>
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={auditLogsQuery.data?.count ?? 0}
              skip={auditSkip}
              take={auditTake}
              onPageChange={setAuditSkip}
              onPageSizeChange={(nextTake) => {
                setAuditTake(nextTake);
                setAuditSkip(0);
              }}
              itemLabel="audit events"
            />
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
