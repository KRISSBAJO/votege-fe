"use client";

import { useDeferredValue, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Rocket, ShieldAlert, Users } from "lucide-react";

import { adminApi, lifecycleApi, platformApi } from "@/lib/api";
import { useRequiredSession } from "@/hooks/use-auth";
import { useSiteTheme } from "@/components/providers/site-theme-provider";
import { useStatusToast } from "@/hooks/use-status-toast";
import { hasAnyPermission } from "@/lib/permissions";
import { getSiteThemePreset } from "@/lib/site-theme";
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

const ADMIN_ACCESS = ["USER_READ_ANY", "AUDIT_LOG_READ", "PLATFORM_ADMIN"];

export default function AdminPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();
  const { theme, setTheme, presets } = useSiteTheme();

  const canAccess = hasAnyPermission(session.permissions, ADMIN_ACCESS);
  const canManageTheme = hasAnyPermission(session.permissions, ["PLATFORM_ADMIN"]);

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [usersSkip, setUsersSkip] = useState(0);
  const [usersTake, setUsersTake] = useState(12);
  const [auditSkip, setAuditSkip] = useState(0);
  const [auditTake, setAuditTake] = useState(12);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [activeTab, setActiveTab] = useState("users");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);

  const usersQuery = useQuery({
    queryKey: [
      "admin",
      "users",
      deferredSearch,
      roleFilter,
      statusFilter,
      usersSkip,
      usersTake,
    ],
    queryFn: () =>
      adminApi.listUsers({
        search: deferredSearch || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        skip: usersSkip,
        take: usersTake,
      }),
    enabled: canAccess,
  });

  const auditLogsQuery = useQuery({
    queryKey: ["admin", "audit-logs", auditSkip, auditTake],
    queryFn: () => adminApi.listAuditLogs({ skip: auditSkip, take: auditTake }),
    enabled: canAccess,
  });

  const selectedUser =
    usersQuery.data?.items.find((item) => item.id === selectedUserId) ?? null;
  const suspendedUsers =
    usersQuery.data?.items.filter((item) => item.status === "SUSPENDED").length ?? 0;

  const updateUserMutation = useMutation({
    mutationFn: ({
      userId,
      role,
      status,
      note,
    }: {
      userId: string;
      role?: string;
      status?: string;
      note?: string;
    }) => adminApi.updateUser(userId, { role, status, note }),
    onSuccess() {
      setStatusMessage("User updated.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      void queryClient.invalidateQueries({ queryKey: ["auth"] });
      setAdminNote("");
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update that user.",
      );
    },
  });

  const runDueMutation = useMutation({
    mutationFn: lifecycleApi.runDue,
    onSuccess(result) {
      setStatusMessage(
        `Lifecycle sweep complete. ${result.changed} competitions changed out of ${result.scanned}.`,
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
      void queryClient.invalidateQueries({ queryKey: ["competitions"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not run due competition transitions.",
      );
    },
  });

  const updateThemeMutation = useMutation({
    mutationFn: (siteTheme: "sage" | "ocean" | "sunset" | "slate" | "familyGlow") =>
      platformApi.updateTheme({ siteTheme }),
    onSuccess(result) {
      setTheme(result.siteTheme);
      setStatusMessage(`${getSiteThemePreset(result.siteTheme).label} is now active.`);
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update the platform theme.",
      );
    },
  });

  if (!canAccess) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-6" data-testid="admin-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}
      {usersQuery.error || auditLogsQuery.error ? (
        <div className="rounded-[24px] bg-[#F8ECE8] px-5 py-4 text-sm text-[#8A3B2E]">
          Some admin data could not be loaded. Try refreshing this page or narrowing the current filters.
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Platform admin"
        title="Manage users, platform posture, and audit visibility."
        description="This workspace is for site-admin and support-led access control, lifecycle intervention, and platform-level history review."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <ShieldAlert className="h-3.5 w-3.5" />
            Admin workspace
          </div>
        }
        actions={
          <Button
            variant="secondary"
            onClick={() => runDueMutation.mutate()}
            disabled={runDueMutation.isPending}
          >
            <Rocket className="h-4 w-4" />
            Run due lifecycle
          </Button>
        }
        aside={
          <>
            <div className="rounded-[22px] bg-[#F4F2E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                Current view
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {usersQuery.data?.count ?? 0} users
              </div>
              <div className="mt-1 text-sm text-slate-500">
                {auditLogsQuery.data?.count ?? 0} audit events in the latest feed
              </div>
            </div>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <WorkspaceStatCard
          label="Users in view"
          value={usersQuery.data?.count ?? 0}
          hint="Current filtered support/admin result"
        />
        <WorkspaceStatCard
          label="Suspended"
          value={suspendedUsers}
          hint="Suspended accounts in the current view"
        />
        <WorkspaceStatCard
          label="Recent audit events"
          value={auditLogsQuery.data?.count ?? 0}
          hint="Latest platform activity sample"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          { value: "users", label: "Users" },
          { value: "audit", label: "Audit" },
          { value: "platform", label: "Platform" },
        ]}
      />

      {activeTab === "users" ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <Panel className="rounded-[30px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Platform control
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Site-admin and support operations
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-[#F4F2E8] px-4 py-2 text-sm text-slate-600">
                {usersQuery.data?.count ?? 0} users in view
              </div>
              <Button
                variant="secondary"
                onClick={() => runDueMutation.mutate()}
                disabled={runDueMutation.isPending}
              >
                <Rocket className="h-4 w-4" />
                Run due lifecycle
              </Button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setUsersSkip(0);
              }}
              placeholder="Search users by name, email, or username..."
            />
            <Select
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value);
                setUsersSkip(0);
              }}
            >
              <option value="">All roles</option>
              {[
                "SITE_ADMIN",
                "ORGANIZER",
                "ORGANIZER_STAFF",
                "CONTESTANT",
                "JUDGE",
                "VOTER",
                "MODERATOR",
                "SUPPORT",
              ].map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setUsersSkip(0);
              }}
            >
              <option value="">All statuses</option>
              {[
                "ACTIVE",
                "INVITED",
                "SUSPENDED",
                "DISABLED",
                "PENDING_VERIFICATION",
              ].map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </div>

          <div className="mt-6 space-y-4">
            {usersQuery.data?.items.length ? (
              usersQuery.data.items.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => {
                    setSelectedUserId(user.id);
                    setSelectedRole(user.role);
                    setSelectedStatus(user.status);
                    setAdminNote("");
                  }}
                  className={`grid w-full gap-4 rounded-[24px] border px-4 py-4 text-left transition md:grid-cols-[minmax(0,1fr)_auto] ${
                    selectedUserId === user.id
                      ? "border-[#5F673D]/24 bg-[#F4F2E8]"
                      : "border-black/6 bg-white hover:border-[#5F673D]/18"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                        {user.fullName || user.email || user.username || user.id}
                      </div>
                      <StatusBadge value={user.status} />
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {user.role.replaceAll("_", " ")} ·{" "}
                      {user.email || user.username || "No primary identifier"}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      Last login {user.lastLoginAt ? formatDate(user.lastLoginAt) : "Never"}
                    </div>
                  </div>
                  <div className="text-sm text-slate-500">
                    Failed logins: {user.failedLoginCount}
                  </div>
                </button>
              ))
            ) : (
              <EmptyState
                title="No users found"
                description="Adjust your filters or seed sample users to begin support operations."
              />
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={usersQuery.data?.count ?? 0}
              skip={usersSkip}
              take={usersTake}
              onPageChange={setUsersSkip}
              onPageSizeChange={(nextTake) => {
                setUsersTake(nextTake);
                setUsersSkip(0);
              }}
              itemLabel="users"
            />
          </div>
        </Panel>
          <div className="space-y-6">
            <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              User action
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Elevate, suspend, or restore access
            </h2>

            {selectedUser ? (
              <div className="mt-6 grid gap-4">
                <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                  <div className="text-sm text-slate-500">Selected user</div>
                  <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                    {selectedUser.fullName || selectedUser.email || selectedUser.id}
                  </div>
                  <div className="mt-1 text-sm text-slate-600">
                    {selectedUser.id}
                  </div>
                </div>

                <Select
                  value={selectedRole}
                  onChange={(event) => setSelectedRole(event.target.value)}
                >
                  {[
                    "SITE_ADMIN",
                    "ORGANIZER",
                    "ORGANIZER_STAFF",
                    "CONTESTANT",
                    "JUDGE",
                    "VOTER",
                    "MODERATOR",
                    "SUPPORT",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>

                <Select
                  value={selectedStatus}
                  onChange={(event) => setSelectedStatus(event.target.value)}
                >
                  {[
                    "ACTIVE",
                    "INVITED",
                    "SUSPENDED",
                    "DISABLED",
                    "PENDING_VERIFICATION",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>

                <Textarea
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  placeholder="Explain why this change is being made..."
                />

                <Button
                  className="w-full justify-center"
                  onClick={() =>
                    updateUserMutation.mutate({
                      userId: selectedUser.id,
                      role:
                        selectedRole !== selectedUser.role ? selectedRole : undefined,
                      status:
                        selectedStatus !== selectedUser.status
                          ? selectedStatus
                          : undefined,
                      note: adminNote || undefined,
                    })
                  }
                  disabled={
                    updateUserMutation.isPending ||
                    (!adminNote &&
                      selectedRole === selectedUser.role &&
                      selectedStatus === selectedUser.status)
                  }
                >
                  Save user update
                </Button>
              </div>
            ) : (
              <div className="mt-6">
                <EmptyState
                  title="Select a user"
                  description="Choose a user from the list to adjust role, status, or access posture."
                />
              </div>
            )}
          </Panel>
          </div>
        </div>
      ) : null}

      {activeTab === "audit" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Audit feed
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Recent platform activity
              </h2>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {auditLogsQuery.data?.items.length ? (
              auditLogsQuery.data.items.map((log) => (
                <div
                  key={log.id}
                  className="rounded-[22px] border border-black/6 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="font-medium text-slate-950">{log.action}</div>
                    <div className="text-xs uppercase tracking-[0.16em] text-slate-400">
                      {log.entityType}
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-slate-500">
                    {log.entityId} · {formatDate(log.createdAt)}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No audit logs available"
                description="Administrative actions, payment changes, and moderation decisions will appear here."
              />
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

      {activeTab === "platform" ? (
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-[#5F673D]" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Support posture
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                What this workspace is for
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              "Promote or restrict users without leaving the FE.",
              "Review audit history while you resolve support escalations.",
              "Trigger due lifecycle transitions when competitions need manual intervention.",
            ].map((item) => (
              <div
                key={item}
                className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm leading-7 text-slate-600"
              >
                {item}
              </div>
            ))}
          </div>
          {canManageTheme ? (
            <div className="mt-6">
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Site theme
              </div>
              <h3 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Switch the dashboard chrome with one preset
              </h3>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                Pick one of five curated palettes for the current app environment. The shell, buttons, tabs, and shared chrome update instantly.
              </p>

              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                {presets.map((preset) => {
                  const active = preset.id === theme;

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateThemeMutation.mutate(preset.id)}
                      className={`min-h-[172px] rounded-[24px] border px-4 py-4 text-left transition ${
                        active
                          ? "border-[rgba(var(--brand-rgb),0.24)] bg-[var(--brand-soft)] shadow-[0_18px_36px_rgba(var(--brand-rgb),0.14)]"
                          : "border-black/6 bg-white hover:border-[rgba(var(--brand-rgb),0.18)]"
                      }`}
                      disabled={updateThemeMutation.isPending}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-base font-semibold tracking-[-0.03em] text-slate-950">
                          {preset.label}
                        </div>
                        {active ? (
                          <div className="rounded-full bg-[var(--brand)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-contrast)]">
                            Active
                          </div>
                        ) : null}
                      </div>
                      <div className="mt-2 min-h-[44px] text-sm leading-6 text-slate-500">
                        {preset.description}
                      </div>
                      <div className="mt-4 flex items-center gap-2">
                        {preset.swatches.map((swatch) => (
                          <span
                            key={swatch}
                            className="h-8 w-8 rounded-full border border-black/8 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
                            style={{ backgroundColor: swatch }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-[22px] bg-[#F4F2E8] px-4 py-4 text-sm text-slate-600">
                Current preset:{" "}
                <span className="font-semibold text-slate-950">
                  {getSiteThemePreset(theme).label}
                </span>
              </div>
            </div>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              onClick={() => runDueMutation.mutate()}
              disabled={runDueMutation.isPending}
            >
              <Rocket className="h-4 w-4" />
              Run due lifecycle
            </Button>
          </div>
      </Panel>
      ) : null}
    </div>
  );
}
