"use client";

import { useDeferredValue, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2 } from "lucide-react";

import { organizationsApi } from "@/lib/api";
import type { OrganizationSummary } from "@/lib/api/contracts";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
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
import { Textarea } from "@/components/ui/textarea";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { slugify } from "@/lib/slug";

const ORGANIZATION_ACCESS = [
  "ORGANIZATION_CREATE",
  "ORGANIZATION_READ",
  "ORGANIZATION_UPDATE",
  "ORGANIZATION_MEMBER_MANAGE",
];

export default function OrganizationsPage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();
  const canAccess = hasAnyPermission(session.permissions, ORGANIZATION_ACCESS);

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [activeTab, setActiveTab] = useState("directory");
  const [isActiveFilter, setIsActiveFilter] = useState("");
  const [organizationsSkip, setOrganizationsSkip] = useState(0);
  const [organizationsTake, setOrganizationsTake] = useState(12);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [memberUserId, setMemberUserId] = useState("");
  const [memberRole, setMemberRole] = useState("ORGANIZER_STAFF");
  const [memberTitle, setMemberTitle] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);

  const organizationsQuery = useQuery({
    queryKey: ["organizations", deferredSearch, isActiveFilter, organizationsSkip, organizationsTake],
    queryFn: () =>
      organizationsApi.list({
        search: deferredSearch || undefined,
        isActive:
          isActiveFilter === ""
            ? undefined
            : isActiveFilter === "ACTIVE",
        skip: organizationsSkip,
        take: organizationsTake,
      }),
  });

  const activeOrganizationId =
    organizationsQuery.data?.items.some((item) => item.id === selectedOrganizationId)
      ? selectedOrganizationId
      : organizationsQuery.data?.items[0]?.id ?? "";

  const membersQuery = useQuery({
    queryKey: ["organizations", activeOrganizationId, "members"],
    queryFn: () => organizationsApi.listMembers(activeOrganizationId),
    enabled: Boolean(activeOrganizationId) && canAccess,
  });

  const createOrganizationMutation = useMutation({
    mutationFn: organizationsApi.create,
    onSuccess(result) {
      setStatusMessage("Organization created.");
      setSelectedOrganizationId(result.id);
      setName("");
      setSlug("");
      setDescription("");
      setSupportEmail("");
      setWebsiteUrl("");
      void queryClient.invalidateQueries({ queryKey: ["organizations"] });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create organization.",
      );
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: ({
      organizationId,
      userId,
      role,
      title,
    }: {
      organizationId: string;
      userId: string;
      role: string;
      title?: string;
    }) => organizationsApi.addMember(organizationId, { userId, role, title }),
    onSuccess() {
      setStatusMessage("Member added or reactivated.");
      setMemberUserId("");
      setMemberTitle("");
      void queryClient.invalidateQueries({
        queryKey: ["organizations", activeOrganizationId, "members"],
      });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not add the member.",
      );
    },
  });

  if (!canAccess) {
    return <NoPermission />;
  }

  const organizations = organizationsQuery.data?.items ?? [];
  const members = membersQuery.data?.items ?? [];
  const activeOrganization =
    organizations.find((item) => item.id === activeOrganizationId) ?? null;
  const activeMembersCount = members.length;
  const totalCompetitions = organizations.reduce(
    (total, organization) => total + organization.competitionsCount,
    0,
  );

  return (
    <div className="space-y-6" data-testid="organizations-dashboard-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <WorkspaceHero
        eyebrow="Organization workspace"
        title="Shape the teams and brands behind each competition."
        description="Create operating entities, keep staff access organized, and track which teams are actively running the Votege platform."
        badges={
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            <Building2 className="h-3.5 w-3.5" />
            Multi-organization control
          </div>
        }
        actions={
          <div className="w-full max-w-sm">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px]">
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setOrganizationsSkip(0);
                }}
                placeholder="Search organizations..."
              />
              <Select
                value={isActiveFilter}
                onChange={(event) => {
                  setIsActiveFilter(event.target.value);
                  setOrganizationsSkip(0);
                }}
              >
                <option value="">All states</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
          </div>
        }
        aside={
          <>
            <div className="rounded-[22px] bg-[#F3F1E8] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                Selected organization
              </div>
              <div className="mt-2 text-xl font-semibold tracking-[-0.04em] text-slate-950">
                {activeOrganization?.name || "Choose an organization"}
              </div>
              <div className="mt-2 text-sm text-slate-500">
                {activeOrganization
                  ? `${activeOrganization.membersCount} members · ${activeOrganization.competitionsCount} competitions`
                  : "Select an organization to manage team membership."}
              </div>
            </div>

            {organizationsQuery.error ? (
              <div className="rounded-[22px] bg-[#FBF1ED] px-4 py-4 text-sm text-[#8A3B2E]">
                {organizationsQuery.error instanceof Error
                  ? organizationsQuery.error.message
                  : "Organizations could not be loaded right now."}
              </div>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <WorkspaceStatCard
          label="Organizations"
          value={organizations.length}
          hint="Visible in the current search scope"
        />
        <WorkspaceStatCard
          label="Competitions"
          value={totalCompetitions}
          hint="Total competitions across loaded organizations"
        />
        <WorkspaceStatCard
          label="Members in focus"
          value={activeMembersCount}
          hint="Team members in the selected organization"
        />
      </div>

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: "directory",
            label: "Directory",
            hint: "Browse organizations in the current scope.",
          },
          {
            value: "create",
            label: "Create organization",
            hint: "Launch a new operating workspace.",
          },
          {
            value: "members",
            label: "Members",
            hint: "Manage team membership for the selected organization.",
          },
        ]}
      />

      {activeTab === "directory" ? (
        <Panel className="rounded-[30px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Organizations
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                Create and manage operating entities
              </h2>
            </div>
            <div className="rounded-full bg-[#F4F2E8] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
              {organizations.length} loaded
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {organizationsQuery.isLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading organizations...
              </div>
            ) : organizationsQuery.error ? (
              <EmptyState
                title="Organizations could not be loaded"
                description="Refresh the page or try a narrower search once the backend is reachable."
              />
            ) : organizations.length ? (
              organizations.map((organization: OrganizationSummary) => (
                <button
                  key={organization.id}
                  type="button"
                  onClick={() => setSelectedOrganizationId(organization.id)}
                  className={`grid w-full gap-3 rounded-[24px] border px-4 py-4 text-left transition md:grid-cols-[minmax(0,1fr)_auto] ${
                    activeOrganizationId === organization.id
                      ? "border-[#5F673D]/24 bg-[#F4F2E8]"
                      : "border-black/6 bg-white hover:border-[#5F673D]/18"
                  }`}
                >
                  <div>
                    <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                      {organization.name}
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      {organization.slug} · {organization.membersCount} members ·{" "}
                      {organization.competitionsCount} competitions
                    </div>
                    <p className="mt-3 text-sm leading-7 text-slate-600">
                      {organization.description || "No description provided yet."}
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-slate-700">
                    {organization.isActive ? "Active" : "Inactive"}
                  </div>
                </button>
              ))
            ) : (
              <EmptyState
                title="No organizations yet"
                description="Create your first organization to start grouping competitions, staff, and branding."
              />
            )}
          </div>

          <div className="mt-6">
            <PaginationControls
              count={organizationsQuery.data?.count ?? 0}
              skip={organizationsSkip}
              take={organizationsTake}
              onPageChange={setOrganizationsSkip}
              onPageSizeChange={(nextTake) => {
                setOrganizationsTake(nextTake);
                setOrganizationsSkip(0);
              }}
              itemLabel="organizations"
            />
          </div>
        </Panel>
      ) : null}

      {activeTab === "create" ? (
        <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              New organization
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Launch a new workspace
            </h2>

            <div className="mt-6 grid gap-4">
              <Input
                value={name}
                onChange={(event) => {
                  const value = event.target.value;
                  setName(value);
                  setSlug((current) => (current ? current : slugify(value)));
                }}
                placeholder="Votege Campus Network"
              />
              <Input
                value={slug}
                onChange={(event) => setSlug(slugify(event.target.value))}
                placeholder="votege-campus-network"
              />
              <Textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe this organization..."
              />
              <Input
                value={supportEmail}
                onChange={(event) => setSupportEmail(event.target.value)}
                placeholder="support@example.com"
              />
              <Input
                value={websiteUrl}
                onChange={(event) => setWebsiteUrl(event.target.value)}
                placeholder="https://example.com"
              />
              <Button
                className="w-full justify-center"
                onClick={() =>
                  createOrganizationMutation.mutate({
                    name,
                    slug,
                    description: description || undefined,
                    supportEmail: supportEmail || undefined,
                    websiteUrl: websiteUrl || undefined,
                  })
                }
                disabled={createOrganizationMutation.isPending || !name || !slug}
              >
                {createOrganizationMutation.isPending
                  ? "Creating..."
                  : "Create organization"}
              </Button>
            </div>
          </Panel>
      ) : null}

      {activeTab === "members" ? (
          <Panel className="rounded-[30px]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Members
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Team access for the selected organization
            </h2>

            {activeOrganizationId ? (
              <>
                <div className="mt-6 grid gap-3">
                  <Input
                    value={memberUserId}
                    onChange={(event) => setMemberUserId(event.target.value)}
                    placeholder="User ID"
                  />
                  <Select
                    value={memberRole}
                    onChange={(event) => setMemberRole(event.target.value)}
                  >
                    {[
                      "ORGANIZER",
                      "ORGANIZER_STAFF",
                      "SUPPORT",
                      "MODERATOR",
                      "JUDGE",
                    ].map((role) => (
                      <option key={role} value={role}>
                        {role.replaceAll("_", " ")}
                      </option>
                    ))}
                  </Select>
                  <Input
                    value={memberTitle}
                    onChange={(event) => setMemberTitle(event.target.value)}
                    placeholder="Program Manager"
                  />
                  <Button
                    variant="secondary"
                    className="w-full justify-center"
                    onClick={() =>
                      addMemberMutation.mutate({
                        organizationId: activeOrganizationId,
                        userId: memberUserId,
                        role: memberRole,
                        title: memberTitle || undefined,
                      })
                    }
                    disabled={
                      addMemberMutation.isPending ||
                      !activeOrganizationId ||
                      !memberUserId
                    }
                  >
                    {addMemberMutation.isPending ? "Saving..." : "Add member"}
                  </Button>
                </div>

                <div className="mt-6 space-y-3">
                  {membersQuery.isLoading ? (
                    <div className="py-8 text-center text-sm text-slate-500">
                      Loading organization members...
                    </div>
                  ) : membersQuery.error ? (
                    <EmptyState
                      title="Members could not be loaded"
                      description="Try selecting the organization again or refreshing the page."
                    />
                  ) : members.length ? (
                    members.map((member) => (
                      <div
                        key={member.id}
                        className="rounded-[22px] border border-black/6 px-4 py-3"
                      >
                        <div className="font-medium text-slate-950">
                          {member.fullName || member.email || member.userId}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {member.role.replaceAll("_", " ")}
                          {member.title ? ` · ${member.title}` : ""}
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      title="No members loaded"
                      description="Add a member by user ID or select another organization."
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="mt-6">
                <EmptyState
                  title="Choose an organization"
                  description="Select an organization from the list to review or add members."
                />
              </div>
            )}
          </Panel>
      ) : null}
    </div>
  );
}
