"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LifeBuoy, MessageSquareText } from "lucide-react";

import { competitionsApi, supportApi } from "@/lib/api";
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

const SUPPORT_ACCESS = [
  "SUPPORT_TICKET_CREATE",
  "SUPPORT_TICKET_READ_SELF",
  "SUPPORT_MANAGE",
];

export default function SupportPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();

  const canAccess = hasAnyPermission(session.permissions, SUPPORT_ACCESS);
  const canManage = hasAnyPermission(session.permissions, ["SUPPORT_MANAGE"]);

  const [activeTab, setActiveTab] = useState("create");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);
  const [competitionId, setCompetitionId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [manageStatus, setManageStatus] = useState("IN_PROGRESS");
  const [managePriority, setManagePriority] = useState("NORMAL");
  const [manageNote, setManageNote] = useState("");
  const [myStatusFilter, setMyStatusFilter] = useState("");
  const [myPriorityFilter, setMyPriorityFilter] = useState("");
  const [myTicketsSkip, setMyTicketsSkip] = useState(0);
  const [myTicketsTake, setMyTicketsTake] = useState(10);
  const [manageSearch, setManageSearch] = useState("");
  const [manageStatusFilter, setManageStatusFilter] = useState("");
  const [managePriorityFilter, setManagePriorityFilter] = useState("");
  const [manageableSkip, setManageableSkip] = useState(0);
  const [manageableTake, setManageableTake] = useState(10);

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "support-selectable"],
    queryFn: () => competitionsApi.listManageable({ take: 50 }),
    enabled: canAccess,
  });

  const myTicketsQuery = useQuery({
    queryKey: ["support", "mine", myStatusFilter, myPriorityFilter, myTicketsSkip, myTicketsTake],
    queryFn: () =>
      supportApi.listMine({
        status: myStatusFilter || undefined,
        priority: myPriorityFilter || undefined,
        skip: myTicketsSkip,
        take: myTicketsTake,
      }),
    enabled: canAccess,
  });

  const manageableTicketsQuery = useQuery({
    queryKey: [
      "support",
      "manageable",
      manageSearch,
      manageStatusFilter,
      managePriorityFilter,
      manageableSkip,
      manageableTake,
    ],
    queryFn: () =>
      supportApi.listManageable({
        search: manageSearch || undefined,
        status: manageStatusFilter || undefined,
        priority: managePriorityFilter || undefined,
        skip: manageableSkip,
        take: manageableTake,
      }),
    enabled: canManage,
  });

  const selectedTicket =
    manageableTicketsQuery.data?.items.find((item) => item.id === selectedTicketId) ??
    null;
  const openManageableTickets =
    manageableTicketsQuery.data?.items.filter((item) => item.status === "OPEN").length ??
    0;
  const unassignedTickets =
    manageableTicketsQuery.data?.items.filter((item) => !item.assigneeId).length ?? 0;

  const createTicketMutation = useMutation({
    mutationFn: supportApi.create,
    onSuccess() {
      setStatusMessage("Support ticket created.");
      setCompetitionId("");
      setSubject("");
      setBody("");
      setPriority("NORMAL");
      void queryClient.invalidateQueries({ queryKey: ["support", "mine"] });
      void queryClient.invalidateQueries({ queryKey: ["support", "manageable"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create support ticket.",
      );
    },
  });

  const assignTicketMutation = useMutation({
    mutationFn: ({
      ticketId,
      assigneeId: nextAssigneeId,
      note,
    }: {
      ticketId: string;
      assigneeId?: string | null;
      note?: string;
    }) => supportApi.assign(ticketId, { assigneeId: nextAssigneeId, note }),
    onSuccess() {
      setStatusMessage("Support ticket assignment updated.");
      void queryClient.invalidateQueries({ queryKey: ["support", "manageable"] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({
      ticketId,
      status,
      priority: nextPriority,
      note,
    }: {
      ticketId: string;
      status: string;
      priority?: string;
      note?: string;
    }) => supportApi.updateStatus(ticketId, { status, priority: nextPriority, note }),
    onSuccess() {
      setStatusMessage("Support ticket status updated.");
      void queryClient.invalidateQueries({ queryKey: ["support", "manageable"] });
      void queryClient.invalidateQueries({ queryKey: ["support", "mine"] });
    },
  });

  if (!canAccess) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-6" data-testid="support-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}
      {myTicketsQuery.error || manageableTicketsQuery.error ? (
        <div className="rounded-[24px] bg-[#F8ECE8] px-5 py-4 text-sm text-[#8A3B2E]">
          Some support queues could not be loaded. Try refreshing this workspace before applying a ticket action.
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Support workspace"
        title="Open, route, and resolve user and competition issues faster."
        description="Support can open new tickets, review owned issues, and manage the operational queue from one page with clearer workload visibility."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <LifeBuoy className="h-3.5 w-3.5" />
            Support desk
          </div>
        }
        aside={
          <>
            <div className="rounded-[22px] bg-[#F4F2E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                Queue snapshot
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {manageableTicketsQuery.data?.count ?? myTicketsQuery.data?.count ?? 0} tickets
              </div>
              <div className="mt-1 text-sm text-slate-500">
                Across your personal and manageable queues
              </div>
            </div>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <WorkspaceStatCard
          label="My tickets"
          value={myTicketsQuery.data?.count ?? 0}
          hint="Tickets you personally opened"
        />
        <WorkspaceStatCard
          label="Open queue"
          value={openManageableTickets}
          hint="Manageable tickets still marked OPEN"
        />
        <WorkspaceStatCard
          label="Unassigned"
          value={unassignedTickets}
          hint="Tickets that still need an owner"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          { value: "create", label: "Create" },
          { value: "mine", label: "My tickets" },
          ...(canManage ? [{ value: "manage", label: "Manage" }] : []),
        ]}
      />

      {activeTab === "create" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <MessageSquareText className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                New ticket
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Ask for help or escalate issues
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-4">
            <Select
              value={competitionId}
              onChange={(event) => setCompetitionId(event.target.value)}
            >
              <option value="">No competition scope</option>
              {competitionsQuery.data?.items.map((competition) => (
                <option key={competition.id} value={competition.id}>
                  {competition.title}
                </option>
              ))}
            </Select>
            <Input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Unable to complete vote purchase"
            />
            <Select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              {["LOW", "NORMAL", "HIGH", "URGENT"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
            <Textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Describe the issue in enough detail for support to act."
            />
            <Button
              className="w-full justify-center"
              onClick={() =>
                createTicketMutation.mutate({
                  competitionId: competitionId || undefined,
                  subject,
                  body,
                  priority,
                })
              }
              disabled={createTicketMutation.isPending || !subject || !body}
            >
              Create ticket
            </Button>
          </div>
        </Panel>
      ) : null}

      {activeTab === "mine" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <LifeBuoy className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                My queue
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Tickets you opened
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Select
              value={myStatusFilter}
              onChange={(event) => {
                setMyStatusFilter(event.target.value);
                setMyTicketsSkip(0);
              }}
            >
              <option value="">All statuses</option>
              {["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
            <Select
              value={myPriorityFilter}
              onChange={(event) => {
                setMyPriorityFilter(event.target.value);
                setMyTicketsSkip(0);
              }}
            >
              <option value="">All priorities</option>
              {["LOW", "NORMAL", "HIGH", "URGENT"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </div>

          <div className="mt-6 space-y-4">
            {myTicketsQuery.data?.items.length ? (
              myTicketsQuery.data.items.map((ticket) => (
                <div
                  key={ticket.id}
                  className="rounded-[24px] border border-black/6 px-4 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                      {ticket.subject}
                    </div>
                    <StatusBadge value={ticket.status} />
                  </div>
                  <div className="mt-2 text-sm text-slate-500">
                    {ticket.priority} · {formatDate(ticket.createdAt)}
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{ticket.body}</p>
                </div>
              ))
            ) : (
              <EmptyState
                title="No tickets yet"
                description="Your support tickets will show here after creation."
              />
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={myTicketsQuery.data?.count ?? 0}
              skip={myTicketsSkip}
              take={myTicketsTake}
              onPageChange={setMyTicketsSkip}
              onPageSizeChange={(nextTake) => {
                setMyTicketsTake(nextTake);
                setMyTicketsSkip(0);
              }}
              itemLabel="tickets"
            />
          </div>
        </Panel>
      ) : null}

      {canManage && activeTab === "manage" ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Manageable tickets
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Support operations queue
            </h2>

          <div className="mt-6 space-y-4">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
              <Input
                value={manageSearch}
                onChange={(event) => {
                  setManageSearch(event.target.value);
                  setManageableSkip(0);
                }}
                placeholder="Search subject or body..."
              />
              <Select
                value={manageStatusFilter}
                onChange={(event) => {
                  setManageStatusFilter(event.target.value);
                  setManageableSkip(0);
                }}
              >
                <option value="">All statuses</option>
                {[
                  "OPEN",
                  "IN_PROGRESS",
                  "WAITING_ON_REQUESTER",
                  "WAITING_ON_SUPPORT",
                  "RESOLVED",
                  "CLOSED",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
              <Select
                value={managePriorityFilter}
                onChange={(event) => {
                  setManagePriorityFilter(event.target.value);
                  setManageableSkip(0);
                }}
              >
                <option value="">All priorities</option>
                {["LOW", "NORMAL", "HIGH", "URGENT"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </div>

            {manageableTicketsQuery.data?.items.length ? (
                manageableTicketsQuery.data.items.map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => {
                      setSelectedTicketId(ticket.id);
                      setManageStatus(ticket.status);
                      setManagePriority(ticket.priority);
                      setAssigneeId(ticket.assigneeId || "");
                      setManageNote("");
                    }}
                    className={`grid w-full gap-4 rounded-[24px] border px-4 py-4 text-left transition md:grid-cols-[minmax(0,1fr)_auto] ${
                      selectedTicketId === ticket.id
                        ? "border-[#5F673D]/24 bg-[#F4F2E8]"
                        : "border-black/6 bg-white hover:border-[#5F673D]/18"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                          {ticket.subject}
                        </div>
                        <StatusBadge value={ticket.status} />
                      </div>
                      <div className="mt-2 text-sm text-slate-500">
                        {ticket.priority} · {ticket.competitionId || "No competition"} ·{" "}
                        {formatDate(ticket.createdAt)}
                      </div>
                    </div>
                    <div className="text-sm text-slate-500">
                      Assignee: {ticket.assigneeId || "Unassigned"}
                    </div>
                  </button>
                ))
              ) : (
                <EmptyState
                  title="No manageable tickets"
                  description="As tickets come in, they will be ready for support routing here."
                />
              )}
            </div>

            <div className="mt-6">
              <PaginationControls
                count={manageableTicketsQuery.data?.count ?? 0}
                skip={manageableSkip}
                take={manageableTake}
                onPageChange={setManageableSkip}
                onPageSizeChange={(nextTake) => {
                  setManageableTake(nextTake);
                  setManageableSkip(0);
                }}
                itemLabel="tickets"
              />
            </div>
          </Panel>

          <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Ticket action
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Assign and resolve
            </h2>

            {selectedTicket ? (
              <div className="mt-6 grid gap-4">
                <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                  <div className="text-sm text-slate-500">Selected ticket</div>
                  <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                    {selectedTicket.subject}
                  </div>
                  <div className="mt-1 text-sm text-slate-600">{selectedTicket.id}</div>
                </div>

                <Input
                  value={assigneeId}
                  onChange={(event) => setAssigneeId(event.target.value)}
                  placeholder="Assignee user ID"
                />
                <Button
                  variant="secondary"
                  className="w-full justify-center"
                  onClick={() =>
                    assignTicketMutation.mutate({
                      ticketId: selectedTicket.id,
                      assigneeId: assigneeId || null,
                      note: manageNote || undefined,
                    })
                  }
                  disabled={assignTicketMutation.isPending}
                >
                  Update assignment
                </Button>

                <Select
                  value={manageStatus}
                  onChange={(event) => setManageStatus(event.target.value)}
                >
                  {[
                    "OPEN",
                    "IN_PROGRESS",
                    "WAITING_ON_REQUESTER",
                    "WAITING_ON_SUPPORT",
                    "RESOLVED",
                    "CLOSED",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>
                <Select
                  value={managePriority}
                  onChange={(event) => setManagePriority(event.target.value)}
                >
                  {["LOW", "NORMAL", "HIGH", "URGENT"].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
                <Textarea
                  value={manageNote}
                  onChange={(event) => setManageNote(event.target.value)}
                  placeholder="Internal support note"
                />
                <Button
                  className="w-full justify-center"
                  onClick={() =>
                    updateStatusMutation.mutate({
                      ticketId: selectedTicket.id,
                      status: manageStatus,
                      priority: managePriority,
                      note: manageNote || undefined,
                    })
                  }
                  disabled={updateStatusMutation.isPending}
                >
                  Save ticket status
                </Button>
              </div>
            ) : (
              <div className="mt-6">
                <EmptyState
                  title="Select a support ticket"
                  description="Choose a ticket from the queue to assign and manage it."
                />
              </div>
            )}
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
