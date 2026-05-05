"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Mail, Send } from "lucide-react";

import { competitionsApi, notificationsApi } from "@/lib/api";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
import { hasAnyPermission } from "@/lib/permissions";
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

const CHANNELS = ["EMAIL", "SMS", "PUSH", "IN_APP", "WEBHOOK"];

export default function NotificationsPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();

  const canReadMine = hasAnyPermission(session.permissions, ["NOTIFICATION_READ_SELF"]);
  const canManage = hasAnyPermission(session.permissions, ["NOTIFICATION_MANAGE"]);

  const [activeTab, setActiveTab] = useState(
    canReadMine ? "inbox" : canManage ? "broadcast" : "queue",
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [preferenceDraft, setPreferenceDraft] = useState<Record<string, boolean>>({});
  const [broadcastChannel, setBroadcastChannel] = useState("EMAIL");
  const [broadcastAudience, setBroadcastAudience] = useState("ALL_PARTICIPANTS");
  const [broadcastSubject, setBroadcastSubject] = useState("");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastBody, setBroadcastBody] = useState("");
  const [customEmails, setCustomEmails] = useState("");
  const [mineStatusFilter, setMineStatusFilter] = useState("");
  const [mineChannelFilter, setMineChannelFilter] = useState("");
  const [mineSkip, setMineSkip] = useState(0);
  const [mineTake, setMineTake] = useState(10);
  const [queueStatusFilter, setQueueStatusFilter] = useState("");
  const [queueChannelFilter, setQueueChannelFilter] = useState("");
  const [queueSkip, setQueueSkip] = useState(0);
  const [queueTake, setQueueTake] = useState(10);

  const mineQuery = useQuery({
    queryKey: ["notifications", "me", mineStatusFilter, mineChannelFilter, mineSkip, mineTake],
    queryFn: () =>
      notificationsApi.listMine({
        status: mineStatusFilter || undefined,
        channel: mineChannelFilter || undefined,
        skip: mineSkip,
        take: mineTake,
      }),
    enabled: canReadMine,
  });

  const preferencesQuery = useQuery({
    queryKey: ["notifications", "preferences"],
    queryFn: notificationsApi.getPreferences,
    enabled: canReadMine,
  });

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "notification-manageable"],
    queryFn: () => competitionsApi.listManageable({ take: 50 }),
    enabled: canManage,
  });

  const activeCompetitionId =
    competitionsQuery.data?.items.some((item) => item.id === selectedCompetitionId)
      ? selectedCompetitionId
      : competitionsQuery.data?.items[0]?.id ?? "";

  const competitionNotificationsQuery = useQuery({
    queryKey: [
      "notifications",
      "competition",
      activeCompetitionId,
      queueStatusFilter,
      queueChannelFilter,
      queueSkip,
      queueTake,
    ],
    queryFn: () =>
      notificationsApi.listCompetition(activeCompetitionId, {
        status: queueStatusFilter || undefined,
        channel: queueChannelFilter || undefined,
        skip: queueSkip,
        take: queueTake,
      }),
    enabled: canManage && Boolean(activeCompetitionId),
  });

  const savePreferencesMutation = useMutation({
    mutationFn: notificationsApi.upsertPreferences,
    onSuccess() {
      setStatusMessage("Notification preferences saved.");
      void queryClient.invalidateQueries({ queryKey: ["notifications", "preferences"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not save notification preferences.",
      );
    },
  });

  const markReadMutation = useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: ["notifications", "me"] });
    },
  });

  const broadcastMutation = useMutation({
    mutationFn: ({
      competitionId,
      payload,
    }: {
      competitionId: string;
      payload: Record<string, unknown>;
    }) => notificationsApi.broadcast(competitionId, payload),
    onSuccess(result) {
      setStatusMessage(
        `Broadcast queued for ${result.createdCount} deliveries and ${result.queuedCount} queue jobs.`,
      );
      setBroadcastSubject("");
      setBroadcastTitle("");
      setBroadcastBody("");
      setCustomEmails("");
      void queryClient.invalidateQueries({
        queryKey: ["notifications", "competition", activeCompetitionId],
      });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Broadcast could not be queued.",
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: notificationsApi.cancel,
    onSuccess() {
      setStatusMessage("Notification cancelled.");
      void queryClient.invalidateQueries({
        queryKey: ["notifications", "competition", activeCompetitionId],
      });
    },
  });

  const retryMutation = useMutation({
    mutationFn: notificationsApi.retry,
    onSuccess() {
      setStatusMessage("Notification retry queued.");
      void queryClient.invalidateQueries({
        queryKey: ["notifications", "competition", activeCompetitionId],
      });
    },
  });

  const getPreferenceValue = (channel: string) =>
    preferenceDraft[channel] ??
    preferencesQuery.data?.items.find((item) => item.channel === channel)?.enabled ??
    true;

  const unreadCount =
    mineQuery.data?.items.filter((item) => !item.readAt).length ?? 0;
  const queuedCompetitionCount =
    competitionNotificationsQuery.data?.items.filter((item) => item.status === "QUEUED")
      .length ?? 0;
  const failedCompetitionCount =
    competitionNotificationsQuery.data?.items.filter((item) => item.status === "FAILED")
      .length ?? 0;

  return (
    <div className="space-y-6" data-testid="notifications-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}
      {mineQuery.error || preferencesQuery.error || competitionNotificationsQuery.error ? (
        <div className="rounded-[24px] bg-[#F8ECE8] px-5 py-4 text-sm text-[#8A3B2E]">
          Some notification data could not be loaded. The page is still usable, but parts of the inbox or delivery queue may be incomplete.
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Notifications center"
        title="Manage delivery channels, inbox state, and competition broadcasts."
        description="Use this workspace for personal notification hygiene and organizer-led audience messaging across email, SMS, push, in-app, and webhook flows."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <BellRing className="h-3.5 w-3.5" />
            Messaging workspace
          </div>
        }
        aside={
          <>
            <div className="rounded-[22px] bg-[#F4F2E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                Active competition
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {competitionsQuery.data?.items.find((item) => item.id === activeCompetitionId)
                  ?.title || "No competition selected"}
              </div>
              <div className="mt-1 text-sm text-slate-500">
                {competitionNotificationsQuery.data?.count ?? 0} deliveries in current queue
              </div>
            </div>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <WorkspaceStatCard
          label="Unread inbox"
          value={unreadCount}
          hint="Notifications you have not marked as read"
        />
        <WorkspaceStatCard
          label="Queued deliveries"
          value={queuedCompetitionCount}
          hint="Competition notifications waiting to send"
        />
        <WorkspaceStatCard
          label="Failed deliveries"
          value={failedCompetitionCount}
          hint="Deliveries needing retry or investigation"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          ...(canReadMine ? [{ value: "inbox", label: "Inbox" }] : []),
          ...(canReadMine ? [{ value: "preferences", label: "Preferences" }] : []),
          ...(canManage ? [{ value: "broadcast", label: "Broadcast" }] : []),
          ...(canManage ? [{ value: "queue", label: "Queue" }] : []),
        ]}
      />

      {activeTab === "inbox" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <BellRing className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Inbox
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Personal notification stream
              </h2>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                value={mineStatusFilter}
                onChange={(event) => {
                  setMineStatusFilter(event.target.value);
                  setMineSkip(0);
                }}
              >
                <option value="">All statuses</option>
                {["QUEUED", "SENT", "FAILED", "CANCELLED"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
              <Select
                value={mineChannelFilter}
                onChange={(event) => {
                  setMineChannelFilter(event.target.value);
                  setMineSkip(0);
                }}
              >
                <option value="">All channels</option>
                {CHANNELS.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            </div>

            {mineQuery.data?.items.length ? (
              mineQuery.data.items.map((notification) => (
                <div
                  key={notification.id}
                  className="rounded-[24px] border border-black/6 px-4 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge value={notification.status} />
                      <div className="text-sm font-semibold text-slate-700">
                        {notification.channel}
                      </div>
                    </div>
                    <div className="text-sm text-slate-500">
                      {formatDate(notification.createdAt)}
                    </div>
                  </div>
                  <div className="mt-3 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                    {notification.title || notification.subject || "Notification"}
                  </div>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {notification.body}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {!notification.readAt ? (
                      <Button
                        variant="secondary"
                        onClick={() => markReadMutation.mutate(notification.id)}
                      >
                        Mark read
                      </Button>
                    ) : (
                      <div className="text-sm text-slate-500">
                        Read {formatDate(notification.readAt)}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No notifications yet"
                description="Broadcasts, payment updates, fraud actions, and support messages will appear here."
              />
              )}
            </div>

            <div className="mt-6">
              <PaginationControls
                count={mineQuery.data?.count ?? 0}
                skip={mineSkip}
                take={mineTake}
                onPageChange={setMineSkip}
                onPageSizeChange={(nextTake) => {
                  setMineTake(nextTake);
                  setMineSkip(0);
                }}
                itemLabel="notifications"
              />
            </div>
        </Panel>
      ) : null}

      {activeTab === "preferences" ? (
        <Panel className="rounded-[30px]">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Preferences
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Delivery channels
                </h2>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {CHANNELS.map((channel) => (
                <label
                  key={channel}
                  className="flex items-center justify-between rounded-[22px] border border-black/6 px-4 py-3"
                >
                  <span className="text-sm font-medium text-slate-700">
                    {channel.replaceAll("_", " ")}
                  </span>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#5F673D]"
                    checked={getPreferenceValue(channel)}
                    onChange={(event) =>
                      setPreferenceDraft((current) => ({
                        ...current,
                        [channel]: event.target.checked,
                      }))
                    }
                  />
                </label>
              ))}
            </div>

            <Button
              className="mt-6 w-full justify-center"
              onClick={() =>
                savePreferencesMutation.mutate({
                  items: CHANNELS.map((channel) => ({
                    channel,
                    enabled: getPreferenceValue(channel),
                  })),
                })
              }
              disabled={savePreferencesMutation.isPending}
            >
              Save preferences
            </Button>
        </Panel>
      ) : null}

      {canManage && activeTab === "broadcast" ? (
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Broadcast studio
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Competition messaging
          </h2>

          <div className="mt-6 grid gap-4">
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
            <Select
              value={broadcastChannel}
              onChange={(event) => setBroadcastChannel(event.target.value)}
            >
              {CHANNELS.map((channel) => (
                <option key={channel} value={channel}>
                  {channel.replaceAll("_", " ")}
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
                "CUSTOM_EMAILS",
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
              placeholder="Broadcast body"
            />
            {broadcastAudience === "CUSTOM_EMAILS" ? (
              <Textarea
                value={customEmails}
                onChange={(event) => setCustomEmails(event.target.value)}
                placeholder="one@email.com, two@email.com"
              />
            ) : null}
            <Button
              className="w-full justify-center"
              onClick={() =>
                broadcastMutation.mutate({
                  competitionId: activeCompetitionId,
                  payload: {
                    channel: broadcastChannel,
                    audience: broadcastAudience,
                    subject: broadcastSubject || undefined,
                    title: broadcastTitle || undefined,
                    body: broadcastBody,
                    customEmails:
                      broadcastAudience === "CUSTOM_EMAILS"
                        ? customEmails
                            .split(/[,\n]/)
                            .map((value) => value.trim())
                            .filter(Boolean)
                        : undefined,
                  },
                })
              }
              disabled={
                broadcastMutation.isPending ||
                !activeCompetitionId ||
                !broadcastBody
              }
            >
              <Send className="h-4 w-4" />
              Queue broadcast
            </Button>
          </div>
        </Panel>
      ) : null}

      {canManage && activeTab === "queue" ? (
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Delivery queue
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Competition notifications
          </h2>

          <div className="mt-6 space-y-3">
            <div className="grid gap-3 lg:grid-cols-2">
              <Select
                value={queueStatusFilter}
                onChange={(event) => {
                  setQueueStatusFilter(event.target.value);
                  setQueueSkip(0);
                }}
              >
                <option value="">All statuses</option>
                {["QUEUED", "SENT", "FAILED", "CANCELLED"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
              <Select
                value={queueChannelFilter}
                onChange={(event) => {
                  setQueueChannelFilter(event.target.value);
                  setQueueSkip(0);
                }}
              >
                <option value="">All channels</option>
                {CHANNELS.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            </div>

            {competitionNotificationsQuery.data?.items.length ? (
              competitionNotificationsQuery.data.items.map((notification) => (
                <div
                  key={notification.id}
                  className="grid gap-4 rounded-[24px] border border-black/6 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge value={notification.status} />
                      <div className="text-sm font-semibold text-slate-700">
                        {notification.channel}
                      </div>
                    </div>
                    <div className="mt-3 text-lg font-semibold tracking-[-0.04em] text-slate-950">
                      {notification.title || notification.subject || "Queued notification"}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {notification.recipientEmail ||
                        notification.recipientPhone ||
                        "System-targeted notification"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {notification.status === "QUEUED" ? (
                      <Button
                        variant="ghost"
                        onClick={() => cancelMutation.mutate(notification.id)}
                      >
                        Cancel
                      </Button>
                    ) : null}
                    {notification.status === "FAILED" ||
                    notification.status === "CANCELLED" ? (
                      <Button
                        variant="secondary"
                        onClick={() => retryMutation.mutate(notification.id)}
                      >
                        Retry
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No competition notifications yet"
                description="Broadcasts and campaign notifications will show up here once queued."
              />
              )}
            </div>

            <div className="mt-6">
              <PaginationControls
                count={competitionNotificationsQuery.data?.count ?? 0}
                skip={queueSkip}
                take={queueTake}
                onPageChange={setQueueSkip}
                onPageSizeChange={(nextTake) => {
                  setQueueTake(nextTake);
                  setQueueSkip(0);
                }}
                itemLabel="deliveries"
              />
            </div>
        </Panel>
      ) : null}
    </div>
  );
}
