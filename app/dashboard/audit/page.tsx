"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileSearch } from "lucide-react";

import { adminApi, competitionsApi } from "@/lib/api";
import { useRequiredSession } from "@/hooks/use-auth";
import { hasAnyPermission } from "@/lib/permissions";
import { NoPermission } from "@/components/shared/no-permission";
import {
  WorkspaceHero,
  WorkspaceStatCard,
} from "@/components/shared/workspace-hero";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { formatDate } from "@/lib/utils";

function toPrettyJson(value: unknown) {
  if (!value) {
    return "No payload";
  }

  return JSON.stringify(value, null, 2);
}

export default function AuditPage() {
  const session = useRequiredSession();
  const canAccess = hasAnyPermission(session.permissions, ["AUDIT_LOG_READ"]);

  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [entityType, setEntityType] = useState("");
  const [actorType, setActorType] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [actorUserId, setActorUserId] = useState("");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedLogId, setSelectedLogId] = useState("");
  const [activeTab, setActiveTab] = useState("logs");
  const [auditSkip, setAuditSkip] = useState(0);
  const [auditTake, setAuditTake] = useState(20);

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "audit-manageable"],
    queryFn: () => competitionsApi.listManageable({ take: 100 }),
    enabled: canAccess,
  });

  const activeCompetitionId =
    competitionsQuery.data?.items.some((item) => item.id === selectedCompetitionId)
      ? selectedCompetitionId
      : "";

  const auditQuery = useQuery({
    queryKey: [
      "audit",
      activeCompetitionId,
      entityType,
      actorType,
      actionFilter,
      actorUserId,
      search,
      dateFrom,
      dateTo,
      auditSkip,
      auditTake,
    ],
    queryFn: () =>
      adminApi.listAuditLogs({
        competitionId: activeCompetitionId || undefined,
        entityType: entityType || undefined,
        actorType: actorType || undefined,
        actorUserId: actorUserId || undefined,
        action: actionFilter || undefined,
        search: search || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        skip: auditSkip,
        take: auditTake,
      }),
    enabled: canAccess,
  });

  const logs = useMemo(() => auditQuery.data?.items ?? [], [auditQuery.data?.items]);
  const selectedLog = logs.find((item) => item.id === selectedLogId) ?? logs[0] ?? null;

  const actorBreakdown = useMemo(() => {
    return logs.reduce<Record<string, number>>((acc, item) => {
      acc[item.actorType] = (acc[item.actorType] ?? 0) + 1;
      return acc;
    }, {});
  }, [logs]);

  if (!canAccess) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-6" data-testid="audit-dashboard-page">
      {auditQuery.error ? (
        <div className="rounded-[24px] bg-[#F8ECE8] px-5 py-4 text-sm text-[#8A3B2E]">
          Audit history could not be loaded for this filter set. Try broadening the query or checking that the backend is available.
        </div>
      ) : null}
      <WorkspaceHero
        eyebrow="Audit browser"
        title="Search platform history with stronger filters and exports."
        description="Use competition, actor, entity, action, and date filters to inspect operational history, then export the filtered result as CSV for compliance or incident review."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <FileSearch className="h-3.5 w-3.5" />
            Audit log browser
          </div>
        }
        actions={
          <a
            href={adminApi.exportAuditLogsUrl({
              competitionId: activeCompetitionId || undefined,
              entityType: entityType || undefined,
              actorType: actorType || undefined,
              actorUserId: actorUserId || undefined,
              action: actionFilter || undefined,
              search: search || undefined,
              dateFrom: dateFrom || undefined,
              dateTo: dateTo || undefined,
              take: 500,
            })}
          >
            <Button variant="secondary">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
        }
        aside={
          <>
            <Select
              value={activeCompetitionId}
              onChange={(event) => {
                setSelectedCompetitionId(event.target.value);
                setAuditSkip(0);
              }}
            >
              <option value="">All accessible competitions</option>
              {competitionsQuery.data?.items.map((competition) => (
                <option key={competition.id} value={competition.id}>
                  {competition.title}
                </option>
              ))}
            </Select>
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setAuditSkip(0);
              }}
              placeholder="Search action, entity id, actor, or IP..."
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                type="datetime-local"
                value={dateFrom}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setAuditSkip(0);
                }}
              />
              <Input
                type="datetime-local"
                value={dateTo}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setAuditSkip(0);
                }}
              />
            </div>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <WorkspaceStatCard
          label="Logs in view"
          value={auditQuery.data?.count ?? 0}
          hint="Current filtered result set"
        />
        <WorkspaceStatCard
          label="User-origin actions"
          value={actorBreakdown.USER ?? 0}
          hint="Manual actions performed by users"
        />
        <WorkspaceStatCard
          label="System-origin actions"
          value={(actorBreakdown.SYSTEM ?? 0) + (actorBreakdown.API ?? 0)}
          hint="Automated or API-driven changes"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: "logs",
            label: "Logs",
            hint: "Filter and browse audit results.",
          },
          {
            value: "detail",
            label: "Detail",
            hint: "Inspect the selected audit payload.",
          },
        ]}
      />

      {activeTab === "logs" ? (
        <Panel className="rounded-[30px]">
          <div className="grid gap-4 lg:grid-cols-4">
            <Select value={entityType} onChange={(event) => {
              setEntityType(event.target.value);
              setAuditSkip(0);
            }}>
              <option value="">All entity types</option>
              {[
                "USER",
                "ORGANIZATION",
                "COMPETITION",
                "CATEGORY",
                "CONTESTANT",
                "VOTE",
                "PAYMENT",
                "JUDGE_SCORE",
                "FRAUD_FLAG",
                "LEADERBOARD",
                "NOTIFICATION",
                "SETTINGS",
                "OTHER",
              ].map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
            <Select value={actorType} onChange={(event) => {
              setActorType(event.target.value);
              setAuditSkip(0);
            }}>
              <option value="">All actor types</option>
              {["USER", "SYSTEM", "API", "WEBHOOK"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
            <Input
              value={actionFilter}
              onChange={(event) => {
                setActionFilter(event.target.value);
                setAuditSkip(0);
              }}
              placeholder="Action contains..."
            />
            <Input
              value={actorUserId}
              onChange={(event) => {
                setActorUserId(event.target.value);
                setAuditSkip(0);
              }}
              placeholder="Actor user ID"
            />
          </div>

          <div className="mt-6 space-y-3">
            {auditQuery.isLoading ? (
              <div className="text-sm text-slate-500">Loading audit logs...</div>
            ) : auditQuery.error ? (
              <EmptyState
                title="Audit logs could not be loaded"
                description="Try adjusting the filters or checking the backend connection."
              />
            ) : logs.length ? (
              logs.map((log) => (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => setSelectedLogId(log.id)}
                  className={`grid w-full gap-4 rounded-[24px] border px-4 py-4 text-left transition md:grid-cols-[minmax(0,1fr)_auto] ${
                    selectedLog?.id === log.id
                      ? "border-[#5F673D]/24 bg-[#F4F2E8]"
                      : "border-black/6 bg-white hover:border-[#5F673D]/18"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="font-medium text-slate-950">{log.action}</div>
                      <StatusBadge value={log.entityType} />
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {log.entityId} · actor {log.actorType}
                      {log.actorUserId ? ` · ${log.actorUserId}` : ""}
                    </div>
                  </div>
                  <div className="text-sm text-slate-500">{formatDate(log.createdAt)}</div>
                </button>
              ))
            ) : (
              <EmptyState
                title="No audit logs match this filter"
                description="Broaden the filters or clear the date/search inputs to see more history."
              />
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={auditQuery.data?.count ?? 0}
              skip={auditSkip}
              take={auditTake}
              onPageChange={setAuditSkip}
              onPageSizeChange={(nextTake) => {
                setAuditTake(nextTake);
                setAuditSkip(0);
              }}
              itemLabel="audit logs"
            />
          </div>
        </Panel>
      ) : null}

      {activeTab === "detail" ? (
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Log detail
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Inspect before and after state
          </h2>

          {selectedLog ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                <div className="text-sm text-slate-500">Selected action</div>
                <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                  {selectedLog.action}
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  {selectedLog.id} · {formatDate(selectedLog.createdAt)}
                </div>
              </div>

              <div className="rounded-[22px] border border-black/6 px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                  Before
                </div>
                <pre className="mt-3 overflow-auto rounded-[18px] bg-[#F8F6EF] p-4 text-xs leading-6 text-slate-700">
                  {toPrettyJson(selectedLog.beforeData)}
                </pre>
              </div>

              <div className="rounded-[22px] border border-black/6 px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                  After
                </div>
                <pre className="mt-3 overflow-auto rounded-[18px] bg-[#F8F6EF] p-4 text-xs leading-6 text-slate-700">
                  {toPrettyJson(selectedLog.afterData)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="Select an audit record"
                description="Choose a log from the left to inspect its before/after payload."
              />
            </div>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
