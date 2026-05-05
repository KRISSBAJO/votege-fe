"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bell,
  FileSearch,
  Gavel,
  Image as ImageIcon,
  LifeBuoy,
  SearchCheck,
  ShieldCheck,
  ShieldAlert,
  Trophy,
} from "lucide-react";

import {
  authApi,
  judgingApi,
  notificationsApi,
  paymentsApi,
  supportApi,
} from "@/lib/api";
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
import { formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();

  const [emailOtp, setEmailOtp] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [activeTab, setActiveTab] = useState("identity");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);

  const sessionsQuery = useQuery({
    queryKey: ["auth", "sessions"],
    queryFn: authApi.sessions,
    enabled: session.isAuthenticated,
  });

  const walletsQuery = useQuery({
    queryKey: ["wallets", "all"],
    queryFn: () => paymentsApi.wallets(),
    enabled: session.isAuthenticated,
  });

  const walletTransactionsQuery = useQuery({
    queryKey: ["wallets", "transactions"],
    queryFn: () => paymentsApi.walletTransactions({ take: 10 }),
    enabled: session.isAuthenticated,
  });

  const notificationsQuery = useQuery({
    queryKey: ["notifications", "me"],
    queryFn: () => notificationsApi.listMine({ take: 5 }),
    enabled: session.isAuthenticated,
  });

  const supportTicketsQuery = useQuery({
    queryKey: ["support", "mine"],
    queryFn: () => supportApi.listMine({ take: 5 }),
    enabled: session.isAuthenticated,
  });

  const myAssignmentsQuery = useQuery({
    queryKey: ["judging", "assignments", "me"],
    queryFn: () => judgingApi.myAssignments({ take: 5 }),
    enabled: hasAnyPermission(session.permissions, [
      "JUDGE_ASSIGNMENT_READ_SELF",
      "JUDGE_SCORECARD_SUBMIT_SELF",
    ]),
  });

  const requestEmailOtpMutation = useMutation({
    mutationFn: authApi.requestEmailVerificationOtp,
    onSuccess(result) {
      setStatusMessage(
        `Verification OTP sent. It expires in ${result.ttlMinutes} minutes.`,
      );
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not send email OTP.",
      );
    },
  });

  const verifyEmailOtpMutation = useMutation({
    mutationFn: authApi.verifyEmailOtp,
    onSuccess() {
      setStatusMessage("Email verification completed.");
      setEmailOtp("");
      void queryClient.invalidateQueries({ queryKey: ["auth"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Email verification failed.",
      );
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess() {
      setStatusMessage("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not change password.",
      );
    },
  });

  const revokeOthersMutation = useMutation({
    mutationFn: authApi.revokeOtherSessions,
    onSuccess() {
      setStatusMessage("Other sessions revoked.");
      void queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not revoke sessions.",
      );
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: authApi.revokeSession,
    onSuccess() {
      setStatusMessage("Session revoked.");
      void queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not revoke that session.",
      );
    },
  });

  const quickLinks = [
    {
      href: "/dashboard/analytics",
      label: "Analytics",
      description: "Track competition health, exports, and live performance.",
      icon: BarChart3,
      visible: hasAnyPermission(session.permissions, [
        "COMPETITION_READ",
        "COMPETITION_UPDATE",
        "AUDIT_LOG_READ",
        "PAYMENT_MANAGE",
      ]),
    },
    {
      href: "/dashboard/competitions",
      label: "Competition studio",
      description: "Create, configure, and operate voting programs.",
      icon: Trophy,
      visible: hasAnyPermission(session.permissions, [
        "COMPETITION_CREATE",
        "COMPETITION_UPDATE",
      ]),
    },
    {
      href: "/dashboard/judging",
      label: "Judging desk",
      description: "Open assignments, save drafts, and manage scoring.",
      icon: Gavel,
      visible: hasAnyPermission(session.permissions, [
        "JUDGE_ASSIGNMENT_READ_SELF",
        "SCORING_MANAGE",
      ]),
    },
    {
      href: "/dashboard/operations",
      label: "Operations",
      description: "Review fraud, intervene on votes, and recover payments.",
      icon: SearchCheck,
      visible: hasAnyPermission(session.permissions, [
        "FRAUD_REVIEW",
        "PAYMENT_MANAGE",
        "AUDIT_LOG_READ",
      ]),
    },
    {
      href: "/dashboard/moderation",
      label: "Moderation",
      description: "Handle contestant disqualification, reinstatement, and archival decisions.",
      icon: ShieldAlert,
      visible: hasAnyPermission(session.permissions, ["MODERATION_MANAGE"]),
    },
    {
      href: "/dashboard/audit",
      label: "Audit",
      description: "Search operational history and export filtered audit trails.",
      icon: FileSearch,
      visible: hasAnyPermission(session.permissions, ["AUDIT_LOG_READ"]),
    },
    {
      href: "/dashboard/notifications",
      label: "Notifications",
      description: "Check inbox items and run competition broadcasts.",
      icon: Bell,
      visible: hasAnyPermission(session.permissions, [
        "NOTIFICATION_READ_SELF",
        "NOTIFICATION_MANAGE",
      ]),
    },
    {
      href: "/dashboard/support",
      label: "Support",
      description: "Open, route, and resolve support issues.",
      icon: LifeBuoy,
      visible: hasAnyPermission(session.permissions, [
        "SUPPORT_TICKET_CREATE",
        "SUPPORT_MANAGE",
      ]),
    },
    {
      href: "/dashboard/media",
      label: "Media pipeline",
      description: "Upload and manage direct storage assets.",
      icon: ImageIcon,
      visible: hasAnyPermission(session.permissions, ["MEDIA_UPLOAD", "MEDIA_MANAGE"]),
    },
  ].filter((item) => item.visible);

  const unreadNotifications =
    notificationsQuery.data?.items.filter((item) => !item.readAt).length ?? 0;
  const openSupportTickets =
    supportTicketsQuery.data?.items.filter((item) => item.status === "OPEN").length ?? 0;
  const activeWallets = walletsQuery.data?.items.length ?? 0;
  const activeSessions = sessionsQuery.data?.sessions.length ?? 0;

  return (
    <div className="space-y-6" data-testid="dashboard-overview-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Workspace overview"
        title="See identity, access, wallet activity, and operating shortcuts without leaving the dashboard."
        description="This is the fastest read on your current role, trust state, active sessions, wallet position, and the workspaces you are most likely to open next."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Account command center
          </div>
        }
        aside={
          <>
            <div className="rounded-[22px] bg-[#F3F1E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                Current role
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {session.user?.role.replaceAll("_", " ")}
              </div>
              <div className="mt-2 text-sm text-slate-500">
                Email verified: {session.user?.emailVerified ? "Yes" : "No"}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link href="/competitions">
                <Button variant="secondary" className="w-full justify-center">
                  Public competitions
                </Button>
              </Link>
              <Button
                variant="secondary"
                className="w-full justify-center"
                onClick={() => requestEmailOtpMutation.mutate()}
                disabled={requestEmailOtpMutation.isPending}
              >
                Verify email
              </Button>
            </div>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <WorkspaceStatCard
          label="Active sessions"
          value={activeSessions}
          hint="Known devices and browser sessions"
        />
        <WorkspaceStatCard
          label="Wallets"
          value={activeWallets}
          hint="Competition and global vote balances"
        />
        <WorkspaceStatCard
          label="Unread inbox"
          value={unreadNotifications}
          hint="Unread personal notifications"
        />
        <WorkspaceStatCard
          label="Open tickets"
          value={openSupportTickets}
          hint="Your support issues still in progress"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          { value: "identity", label: "Identity" },
          { value: "verification", label: "Verification" },
          { value: "sessions", label: "Sessions" },
          { value: "wallets", label: "Wallets" },
          { value: "workspaces", label: "Workspaces" },
          { value: "activity", label: "Activity" },
        ]}
      />

      {activeTab === "identity" ? (
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Identity
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Current account
          </h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
              <div className="text-sm text-slate-500">User</div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {session.user?.fullName || session.user?.firstName}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {session.user?.email || session.user?.username}
              </div>
            </div>
            <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
              <div className="text-sm text-slate-500">Role</div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {session.user?.role.replaceAll("_", " ")}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                Email verified: {session.user?.emailVerified ? "Yes" : "No"}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {session.permissions.map((permission) => (
              <span
                key={permission}
                className="rounded-full bg-[#F4F2E8] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-600"
              >
                {permission.replaceAll("_", " ")}
              </span>
            ))}
          </div>
        </Panel>
      ) : null}

      {activeTab === "verification" ? (
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Verification
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Email verification and password
          </h2>

          <div className="mt-6 space-y-4">
            <Button
              variant="secondary"
              className="w-full justify-center"
              onClick={() => requestEmailOtpMutation.mutate()}
              disabled={requestEmailOtpMutation.isPending}
            >
              {requestEmailOtpMutation.isPending
                ? "Sending email OTP..."
                : "Send email verification OTP"}
            </Button>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <Input
                value={emailOtp}
                onChange={(event) => setEmailOtp(event.target.value)}
                placeholder="Enter 6-digit email OTP"
              />
              <Button
                onClick={() => verifyEmailOtpMutation.mutate({ code: emailOtp })}
                disabled={verifyEmailOtpMutation.isPending || !emailOtp}
              >
                Verify
              </Button>
            </div>

            <div className="grid gap-3">
              <Input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Current password"
              />
              <Input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="New password"
              />
              <Button
                variant="secondary"
                className="w-full justify-center"
                onClick={() =>
                  changePasswordMutation.mutate({
                    currentPassword,
                    newPassword,
                  })
                }
                disabled={
                  changePasswordMutation.isPending ||
                  !currentPassword ||
                  !newPassword
                }
              >
                Change password
              </Button>
            </div>
          </div>
        </Panel>
      ) : null}

      {activeTab === "workspaces" ? (
        <Panel className="rounded-[30px]">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-[#5F673D]" />
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Role workspace
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Quick launch surfaces
            </h2>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[26px] border border-black/6 bg-white px-5 py-5 transition hover:border-[#5F673D]/20 hover:bg-[#FBFAF5]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F2E8] text-[#5F673D]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-4 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                  {item.label}
                </div>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </div>
      </Panel>
      ) : null}

      {activeTab === "sessions" ? (
        <Panel className="rounded-[30px]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Sessions
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Active and historical sessions
              </h2>
            </div>
            <Button
              variant="secondary"
              onClick={() => revokeOthersMutation.mutate()}
              disabled={revokeOthersMutation.isPending}
            >
              Revoke others
            </Button>
          </div>

          <div className="mt-6 space-y-4">
            {sessionsQuery.data?.sessions.length ? (
              sessionsQuery.data.sessions.map((authSession) => (
                <div
                  key={authSession.id}
                  className="grid gap-3 rounded-[24px] border border-black/6 px-4 py-4 md:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                        {authSession.isCurrent ? "Current device" : "Known session"}
                      </div>
                      {authSession.isCurrent ? (
                        <span className="rounded-full bg-[#5F673D]/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4C5531]">
                          Current
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {authSession.userAgent || "Unknown agent"} ·{" "}
                      {authSession.ipAddress || "Unknown IP"}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      Expires {formatDate(authSession.expiresAt)}
                    </div>
                  </div>

                  {!authSession.isCurrent ? (
                    <Button
                      variant="ghost"
                      onClick={() => revokeSessionMutation.mutate(authSession.id)}
                      disabled={revokeSessionMutation.isPending}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </div>
              ))
            ) : (
              <EmptyState
                title="No sessions found"
                description="Sessions will appear here after authentication activity is recorded."
              />
            )}
          </div>
        </Panel>
      ) : null}

      {activeTab === "wallets" ? (
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Wallets
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Vote balances and ledger
          </h2>

          <div className="mt-6 space-y-4">
            {walletsQuery.data?.items.length ? (
              walletsQuery.data.items.map((wallet) => (
                <div
                  key={wallet.id}
                  className="rounded-[24px] bg-[#F4F2E8] px-4 py-4"
                >
                  <div className="text-sm text-slate-500">
                    {wallet.competitionId || "Global wallet"}
                  </div>
                  <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                    {wallet.balance} votes
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No wallet credits yet"
                description="Buy a vote package from a competition page to generate wallet balances."
              />
            )}
          </div>

          {walletTransactionsQuery.data?.items.length ? (
            <div className="mt-6 space-y-3">
              {walletTransactionsQuery.data.items.map((transaction) => (
                <div
                  key={transaction.id}
                  className="grid gap-2 rounded-[22px] border border-black/6 px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium text-slate-900">
                      {transaction.reason}
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {transaction.direction} {transaction.quantity}
                    </div>
                  </div>
                  <div className="text-sm text-slate-500">
                    Balance: {transaction.balanceBefore} to {transaction.balanceAfter}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </Panel>
      ) : null}

      {activeTab === "activity" ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Inbox
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Latest notifications
          </h2>

          <div className="mt-6 space-y-3">
            {notificationsQuery.data?.items.length ? (
              notificationsQuery.data.items.map((notification) => (
                <div
                  key={notification.id}
                  className="rounded-[22px] bg-[#F4F2E8] px-4 py-3"
                >
                  <div className="font-medium text-slate-950">
                    {notification.title || notification.subject || "Notification"}
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {notification.channel} · {formatDate(notification.createdAt)}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No recent notifications"
                description="Notifications will appear here as your account and competitions become active."
              />
            )}
          </div>
        </Panel>

          <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Support
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Latest tickets
          </h2>

          <div className="mt-6 space-y-3">
            {supportTicketsQuery.data?.items.length ? (
              supportTicketsQuery.data.items.map((ticket) => (
                <div
                  key={ticket.id}
                  className="rounded-[22px] bg-[#F4F2E8] px-4 py-3"
                >
                  <div className="font-medium text-slate-950">{ticket.subject}</div>
                  <div className="mt-1 text-sm text-slate-500">
                    {ticket.status} · {ticket.priority}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No support activity"
                description="Your tickets and escalations will appear here."
              />
            )}
          </div>
        </Panel>

          <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Judging
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Assignment snapshot
          </h2>

          <div className="mt-6 space-y-3">
            {myAssignmentsQuery.data?.items.length ? (
              myAssignmentsQuery.data.items.map((assignment) => (
                <div
                  key={assignment.id}
                  className="rounded-[22px] bg-[#F4F2E8] px-4 py-3"
                >
                  <div className="font-medium text-slate-950">
                    {assignment.categoryName || "Competition-wide assignment"}
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {assignment.judgeName} · {formatDate(assignment.assignedAt)}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No assignments yet"
                description="Judge accounts will see active assignments here."
              />
            )}
          </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
