"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Download,
  Eye,
  Radio,
  Trophy,
} from "lucide-react";

import {
  competitionsApi,
  insightsApi,
  paymentsApi,
} from "@/lib/api";
import {
  WorkspaceHero,
  WorkspaceStatCard,
} from "@/components/shared/workspace-hero";
import { LiveStatusPanel } from "@/components/shared/live-status-panel";
import { useCompetitionStream } from "@/hooks/use-competition-stream";
import { useRequiredSession } from "@/hooks/use-auth";
import { hasAnyPermission } from "@/lib/permissions";
import { NoPermission } from "@/components/shared/no-permission";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
} from "@/lib/utils";

function humanizeRealtimeEvent(value: string | null) {
  if (!value) {
    return "Waiting for activity";
  }

  return value.replaceAll(".", " ").replaceAll("_", " ");
}

function shrinkSeries<T>(items: T[], maxPoints: number) {
  if (items.length <= maxPoints) {
    return items;
  }

  const step = Math.ceil(items.length / maxPoints);
  return items.filter((_, index) => index % step === 0).slice(-maxPoints);
}

function buildWindowComparison(
  items: {
    votes: number;
    registrations: number;
    shareClicks: number;
    paidRevenue: string;
  }[],
) {
  const windowSize = Math.min(7, Math.max(1, Math.floor(items.length / 2) || 1));
  const recent = items.slice(-windowSize);
  const previous = items.slice(-(windowSize * 2), -windowSize);

  const sum = <T extends number>(values: T[]) =>
    values.reduce((total, value) => total + value, 0);

  const compare = (current: number, prior: number) => ({
    current,
    prior,
    delta: current - prior,
    direction:
      current === prior ? "flat" : current > prior ? "up" : "down",
  });

  return {
    votes: compare(
      sum(recent.map((item) => item.votes)),
      sum(previous.map((item) => item.votes)),
    ),
    registrations: compare(
      sum(recent.map((item) => item.registrations)),
      sum(previous.map((item) => item.registrations)),
    ),
    shareClicks: compare(
      sum(recent.map((item) => item.shareClicks)),
      sum(previous.map((item) => item.shareClicks)),
    ),
    revenue: compare(
      sum(recent.map((item) => Number(item.paidRevenue || 0))),
      sum(previous.map((item) => Number(item.paidRevenue || 0))),
    ),
    windowSize,
  };
}

export default function AnalyticsPage() {
  const session = useRequiredSession();
  const canAccess = hasAnyPermission(session.permissions, [
    "COMPETITION_READ",
    "COMPETITION_UPDATE",
    "AUDIT_LOG_READ",
    "PAYMENT_MANAGE",
  ]);

  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [timeseriesDays, setTimeseriesDays] = useState("30");
  const [activeTab, setActiveTab] = useState("overview");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [paymentProviderFilter, setPaymentProviderFilter] = useState("");
  const [paymentsSkip, setPaymentsSkip] = useState(0);
  const [paymentsTake, setPaymentsTake] = useState(10);

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "analytics-manageable"],
    queryFn: () =>
      competitionsApi.listManageable({
        take: 100,
      }),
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

  const timeseriesQuery = useQuery({
    queryKey: ["insights", activeCompetitionId, "timeseries", timeseriesDays],
    queryFn: () =>
      insightsApi.timeseries(activeCompetitionId, {
        days: Number(timeseriesDays),
      }),
    enabled: Boolean(activeCompetitionId) && canAccess,
  });

  const funnelQuery = useQuery({
    queryKey: ["insights", activeCompetitionId, "funnel"],
    queryFn: () => insightsApi.funnel(activeCompetitionId),
    enabled: Boolean(activeCompetitionId) && canAccess,
  });

  const topContestantsQuery = useQuery({
    queryKey: ["insights", activeCompetitionId, "top-contestants"],
    queryFn: () => insightsApi.topContestants(activeCompetitionId),
    enabled: Boolean(activeCompetitionId) && canAccess,
  });

  const recentPaymentsQuery = useQuery({
    queryKey: [
      "payments",
      activeCompetitionId,
      "analytics",
      paymentSearch,
      paymentStatusFilter,
      paymentProviderFilter,
      paymentsSkip,
      paymentsTake,
    ],
    queryFn: () =>
      paymentsApi.competitionTransactions(activeCompetitionId, {
        search: paymentSearch || undefined,
        status: paymentStatusFilter || undefined,
        provider: paymentProviderFilter || undefined,
        skip: paymentsSkip,
        take: paymentsTake,
      }),
    enabled: Boolean(activeCompetitionId) && canAccess,
  });

  const stream = useCompetitionStream(activeCompetitionId, Boolean(activeCompetitionId));

  if (!canAccess) {
    return <NoPermission />;
  }

  const competition = competitionQuery.data;
  const overview = overviewQuery.data;
  const timeseries = timeseriesQuery.data;
  const funnel = funnelQuery.data;
  const topContestants = topContestantsQuery.data?.items ?? [];
  const chartItems = shrinkSeries(timeseries?.items ?? [], 24);
  const comparison = buildWindowComparison(timeseries?.items ?? []);
  const maxVotes = Math.max(...chartItems.map((item) => item.votes), 1);
  const maxRevenue = Math.max(
    ...chartItems.map((item) => Number(item.paidRevenue || 0)),
    1,
  );

  return (
    <div className="space-y-6" data-testid="analytics-dashboard-page">
      <WorkspaceHero
        eyebrow="Competition analytics"
        title="Track competition performance with a clearer live view."
        description="Keep overview metrics, trends, payments, exports, and live leaderboard signals in one tighter analytics workspace."
        titleClassName="max-w-[14ch] text-[clamp(1.9rem,2.8vw,3rem)] leading-[0.98] tracking-[-0.06em]"
        descriptionClassName="max-w-xl text-[15px] leading-7"
        badges={
          <>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              <BarChart3 className="h-3.5 w-3.5" />
              Competition analytics
            </div>
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] ${
                stream.connectionState === "live"
                  ? "bg-[#E6F3E5] text-[#365227]"
                  : stream.connectionState === "connecting"
                    ? "bg-[#F4F0E0] text-[#6B6738]"
                    : "bg-[#F3E5E1] text-[#8A3B2E]"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {stream.connectionState === "live"
                ? "Live stream connected"
                : stream.connectionState === "connecting"
                  ? "Connecting to live stream"
                  : "Live stream offline"}
            </div>
          </>
        }
        actions={
          <>
            <Select
              value={activeCompetitionId}
              onChange={(event) => setSelectedCompetitionId(event.target.value)}
              className="min-w-[280px]"
            >
              {competitionsQuery.data?.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </Select>

            <Select
              value={timeseriesDays}
              onChange={(event) => setTimeseriesDays(event.target.value)}
              className="min-w-[160px]"
            >
              {["14", "30", "60", "90", "180"].map((value) => (
                <option key={value} value={value}>
                  Last {value} days
                </option>
              ))}
            </Select>
          </>
        }
        aside={
          <>
            <LiveStatusPanel
              stream={stream}
              compact
              title="Realtime insight feed"
              description="Analytics stays aware of live leaderboard and competition-state changes while this workspace is open."
            />

            <div className="rounded-[22px] bg-[#F3F1E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                Selected competition
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {competition?.title || "Choose a competition"}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                {competition ? <StatusBadge value={competition.status} /> : null}
                <span>{competition?.currency || "--"}</span>
                <span>·</span>
                <span>{competition?.timezone || "--"}</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link href={activeCompetitionId ? `/dashboard/competitions/${activeCompetitionId}` : "#"}>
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
              <Link href={competition ? `/competitions/${competition.id}` : "#"}>
                <Button className="w-full justify-center" disabled={!competition}>
                  <Eye className="h-4 w-4" />
                  Open public page
                </Button>
              </Link>
              <a
                href={activeCompetitionId ? insightsApi.exportPaymentsUrl(activeCompetitionId) : "#"}
                target="_blank"
                rel="noreferrer"
                className={!activeCompetitionId ? "pointer-events-none opacity-55" : undefined}
              >
                <Button variant="secondary" className="w-full justify-center">
                  <Download className="h-4 w-4" />
                  Export payments
                </Button>
              </a>
            </div>

            <div className="rounded-[22px] border border-black/6 px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                Realtime pulse
              </div>
              <div className="mt-2 text-base font-semibold text-slate-950">
                {humanizeRealtimeEvent(stream.lastEventType)}
              </div>
              <div className="mt-1 text-sm text-slate-500">
                {stream.lastEventAt
                  ? `Last event ${formatDate(stream.lastEventAt)}`
                  : "Waiting for the first event on this stream."}
              </div>
            </div>
          </>
        }
        children={
          overview ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Total votes
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {formatCompactNumber(overview.votes.total)}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {formatCompactNumber(overview.votes.paid)} paid ·{" "}
                  {formatCompactNumber(overview.votes.free)} free
                </div>
              </div>
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Net revenue
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {formatCurrency(overview.payments.netRevenue, competition?.currency)}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {overview.payments.paidTransactions} paid txns ·{" "}
                  {overview.payments.refundedTransactions} refunds
                </div>
              </div>
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Registration flow
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {formatCompactNumber(overview.registrations.submitted)}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {overview.registrations.approved} approved ·{" "}
                  {overview.registrations.underReview} under review
                </div>
              </div>
              <div className="rounded-[20px] border border-black/6 bg-white/76 px-4 py-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F673D]">
                  Audience actions
                </div>
                <div className="font-display mt-2 text-[1.75rem] font-bold tracking-[-0.045em] text-slate-950">
                  {formatCompactNumber(overview.sharing.clicks)}
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  {overview.sharing.referralConversions} referral conversions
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
          {
            value: "overview",
            label: "Overview",
            hint: "Snapshot metrics and comparison cards.",
          },
          {
            value: "trends",
            label: "Trends",
            hint: "Timeseries, live movement, and funnel flow.",
          },
          {
            value: "contestants",
            label: "Contestants",
            hint: "Top-ranked contestants and performance view.",
          },
          {
            value: "payments",
            label: "Payments",
            hint: "Recent payment activity and exports.",
          },
        ]}
      />

      {activeTab === "overview" && !overview ? (
        <Panel className="rounded-[28px]">
          <div className="text-sm text-slate-500">Loading overview metrics...</div>
        </Panel>
      ) : null}

      {activeTab === "overview" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <WorkspaceStatCard
          label={`Votes vs previous ${comparison.windowSize} days`}
          value={`${comparison.votes.delta >= 0 ? "+" : ""}${formatCompactNumber(comparison.votes.delta)}`}
          hint={`${formatCompactNumber(comparison.votes.current)} recent vs ${formatCompactNumber(comparison.votes.prior)} prior`}
          className={comparison.votes.direction === "up" ? "bg-[#F5FBF2]" : comparison.votes.direction === "down" ? "bg-[#FCF4F2]" : ""}
        />
        <WorkspaceStatCard
          label={`Revenue vs previous ${comparison.windowSize} days`}
          value={`${comparison.revenue.delta >= 0 ? "+" : ""}${formatCurrency(String(comparison.revenue.delta), competition?.currency)}`}
          hint={`${formatCurrency(String(comparison.revenue.current), competition?.currency)} recent`}
          className={comparison.revenue.direction === "up" ? "bg-[#F5FBF2]" : comparison.revenue.direction === "down" ? "bg-[#FCF4F2]" : ""}
        />
        <WorkspaceStatCard
          label={`Registrations vs previous ${comparison.windowSize} days`}
          value={`${comparison.registrations.delta >= 0 ? "+" : ""}${formatCompactNumber(comparison.registrations.delta)}`}
          hint={`${formatCompactNumber(comparison.registrations.current)} recent`}
          className={comparison.registrations.direction === "up" ? "bg-[#F5FBF2]" : comparison.registrations.direction === "down" ? "bg-[#FCF4F2]" : ""}
        />
        <WorkspaceStatCard
          label={`Share clicks vs previous ${comparison.windowSize} days`}
          value={`${comparison.shareClicks.delta >= 0 ? "+" : ""}${formatCompactNumber(comparison.shareClicks.delta)}`}
          hint={`${formatCompactNumber(comparison.shareClicks.current)} recent`}
          className={comparison.shareClicks.direction === "up" ? "bg-[#F5FBF2]" : comparison.shareClicks.direction === "down" ? "bg-[#FCF4F2]" : ""}
        />
        </div>
      ) : null}

      {activeTab === "trends" ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_360px]">
        <Panel className="rounded-[30px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Timeseries
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Vote and revenue trend
              </h2>
            </div>
            {activeCompetitionId ? (
              <div className="flex flex-wrap gap-2">
                <a
                  href={insightsApi.exportLeaderboardUrl(activeCompetitionId)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button variant="secondary">Leaderboard CSV</Button>
                </a>
                <a
                  href={insightsApi.exportVotesUrl(activeCompetitionId)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button variant="secondary">Votes CSV</Button>
                </a>
              </div>
            ) : null}
          </div>

          {chartItems.length ? (
            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              <div>
                <div className="mb-3 flex items-center justify-between gap-3 text-sm text-slate-500">
                  <span>Votes per day</span>
                  <span>
                    Peak {formatCompactNumber(maxVotes)}
                  </span>
                </div>
                <div className="flex h-64 items-end gap-2 rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                  {chartItems.map((item) => (
                    <div key={item.date} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                      <div
                        className="w-full rounded-t-[10px] bg-[linear-gradient(180deg,#B98C2A_0%,#5F673D_100%)]"
                        style={{
                          height: `${Math.max(10, (item.votes / maxVotes) * 180)}px`,
                        }}
                        title={`${item.date}: ${item.votes} votes`}
                      />
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                        {new Date(item.date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between gap-3 text-sm text-slate-500">
                  <span>Paid revenue per day</span>
                  <span>
                    Peak {formatCurrency(String(maxRevenue), competition?.currency)}
                  </span>
                </div>
                <div className="flex h-64 items-end gap-2 rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                  {chartItems.map((item) => {
                    const value = Number(item.paidRevenue || 0);
                    return (
                      <div key={item.date} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                        <div
                          className="w-full rounded-t-[10px] bg-[linear-gradient(180deg,#0F766E_0%,#285E61_100%)]"
                          style={{
                            height: `${Math.max(10, (value / maxRevenue) * 180)}px`,
                          }}
                          title={`${item.date}: ${item.paidRevenue}`}
                        />
                        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                          {new Date(item.date).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="No timeseries data yet"
                description="Votes, registrations, and revenue will begin charting here once activity lands in this competition."
              />
            </div>
          )}
        </Panel>

        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <Activity className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Live metrics
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                What is moving right now
              </h2>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="rounded-[22px] bg-[#F4F2E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                Leaderboard surface
              </div>
              <div className="mt-2 text-lg font-semibold text-slate-950">
                {competition?.allowLeaderboard ? "Public leaderboard enabled" : "Leaderboard hidden"}
              </div>
              <div className="mt-1 text-sm text-slate-500">
                Stream will keep organizer views current even while the public board is hidden.
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[22px] border border-black/6 px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                  Flagged votes
                </div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {formatCompactNumber(overview?.votes.flagged ?? 0)}
                </div>
              </div>
              <div className="rounded-[22px] border border-black/6 px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                  Locked scorecards
                </div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {formatCompactNumber(overview?.judging.lockedScorecards ?? 0)}
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-black/6 px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                Last stream event
              </div>
              <div className="mt-2 text-base font-semibold text-slate-950">
                {humanizeRealtimeEvent(stream.lastEventType)}
              </div>
              <div className="mt-1 text-sm text-slate-500">
                {stream.lastEventAt
                  ? formatDate(stream.lastEventAt)
                  : "No event has been received yet for this session."}
              </div>
            </div>
          </div>
        </Panel>
      </div>
      ) : null}

      {activeTab === "contestants" ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Funnel
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Audience and conversion journey
          </h2>

          {funnel ? (
            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[
                ["Registration starts", funnel.registrationStarted],
                ["Submitted", funnel.registrationSubmitted],
                ["Approved", funnel.registrationApproved],
                ["Contestants live", funnel.contestantsApproved],
                ["Share clicks", funnel.shareClicks],
                ["Referral conversions", funnel.referralConversions],
                ["Total votes", funnel.totalVotes],
                ["Paid vote quantity", funnel.paidVoteQuantity],
                ["Paid transactions", funnel.paidTransactions],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-[22px] border border-black/6 px-4 py-4"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                    {label}
                  </div>
                  <div className="font-display mt-3 text-3xl font-bold tracking-[-0.06em] text-slate-950">
                    {formatCompactNumber(Number(value))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 text-sm text-slate-500">Loading funnel metrics...</div>
          )}
        </Panel>

        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Top contestants
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Current front-runners
              </h2>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {topContestants.length ? (
              topContestants.map((contestant) => (
                <div
                  key={contestant.contestantId}
                  className="grid gap-3 rounded-[22px] border border-black/6 px-4 py-4 md:grid-cols-[auto_minmax(0,1fr)_auto]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F2E8] text-sm font-semibold text-slate-900">
                    #{contestant.rank ?? "--"}
                  </div>
                  <div>
                    <div className="text-base font-semibold text-slate-950">
                      {contestant.displayName}
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      {contestant.categoryName}
                    </div>
                  </div>
                  <div className="text-sm text-slate-500 md:text-right">
                    <div className="font-semibold text-slate-950">
                      {formatCompactNumber(contestant.totalVotes)} votes
                    </div>
                    <div>{formatCompactNumber(contestant.paidVotes)} paid</div>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No ranked contestants yet"
                description="As votes or judging activity arrive, the front-runners will appear here."
              />
            )}
          </div>
        </Panel>
      </div>
      ) : null}

      {activeTab === "payments" ? (
        <Panel className="rounded-[30px]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
          Recent payments
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
          Latest transaction activity
        </h2>

        <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
          <Input
            value={paymentSearch}
            onChange={(event) => {
              setPaymentSearch(event.target.value);
              setPaymentsSkip(0);
            }}
            placeholder="Search buyer or reference..."
          />
          <Select
            value={paymentStatusFilter}
            onChange={(event) => {
              setPaymentStatusFilter(event.target.value);
              setPaymentsSkip(0);
            }}
          >
            <option value="">All statuses</option>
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
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {recentPaymentsQuery.data?.items.length ? (
            recentPaymentsQuery.data.items.map((transaction) => (
              <div
                key={transaction.id}
                className="rounded-[22px] border border-black/6 px-4 py-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-base font-semibold text-slate-950">
                    {transaction.provider} · {transaction.purpose.replaceAll("_", " ")}
                  </div>
                  <StatusBadge value={transaction.status} />
                </div>
                <div className="mt-2 text-sm text-slate-500">
                  {formatCurrency(transaction.amount, transaction.currency)} ·{" "}
                  {formatDate(transaction.createdAt)}
                </div>
                <div className="mt-2 text-sm text-slate-500">
                  {transaction.buyerEmail || transaction.buyerPhone || "Anonymous checkout"}
                </div>
              </div>
            ))
          ) : (
            <div className="lg:col-span-2">
              <EmptyState
                title="No transactions yet"
                description="Checkout and reconciliation activity will appear here once this competition starts selling votes."
              />
            </div>
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={recentPaymentsQuery.data?.count ?? 0}
              skip={paymentsSkip}
              take={paymentsTake}
              onPageChange={setPaymentsSkip}
              onPageSizeChange={(nextTake) => {
                setPaymentsTake(nextTake);
                setPaymentsSkip(0);
              }}
              itemLabel="payments"
            />
          </div>
      </Panel>
      ) : null}
    </div>
  );
}
