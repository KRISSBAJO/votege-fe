"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  FileSearch,
  Gavel,
  Image as ImageIcon,
  LifeBuoy,
  LogOut,
  SearchCheck,
  ShieldCheck,
  ShieldAlert,
  Trophy,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";

import { authApi } from "@/lib/api";
import { useRequiredSession } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { hasAnyPermission } from "@/lib/permissions";
import { cn, getInitials } from "@/lib/utils";

const navigation = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: ShieldCheck,
    permissions: [],
  },
  {
    href: "/dashboard/organizations",
    label: "Organizations",
    icon: Building2,
    permissions: [
      "ORGANIZATION_CREATE",
      "ORGANIZATION_READ",
      "ORGANIZATION_UPDATE",
      "ORGANIZATION_MEMBER_MANAGE",
    ],
  },
  {
    href: "/dashboard/competitions",
    label: "Competitions",
    icon: Trophy,
    permissions: [
      "COMPETITION_CREATE",
      "COMPETITION_READ",
      "COMPETITION_UPDATE",
      "CATEGORY_CREATE",
      "CATEGORY_UPDATE",
      "VOTE_PACKAGE_MANAGE",
    ],
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    icon: BarChart3,
    permissions: [
      "COMPETITION_READ",
      "COMPETITION_UPDATE",
      "AUDIT_LOG_READ",
      "PAYMENT_MANAGE",
    ],
  },
  {
    href: "/dashboard/contestant",
    label: "My Entries",
    icon: Users,
    permissions: [],
  },
  {
    href: "/dashboard/judging",
    label: "Judging",
    icon: Gavel,
    permissions: [
      "JUDGE_ASSIGNMENT_READ_SELF",
      "JUDGE_SCORECARD_SUBMIT_SELF",
      "JUDGE_ASSIGN",
      "SCORING_MANAGE",
    ],
  },
  {
    href: "/dashboard/operations",
    label: "Operations",
    icon: SearchCheck,
    permissions: ["FRAUD_REVIEW", "PAYMENT_MANAGE", "AUDIT_LOG_READ"],
  },
  {
    href: "/dashboard/moderation",
    label: "Moderation",
    icon: ShieldAlert,
    permissions: ["MODERATION_MANAGE"],
  },
  {
    href: "/dashboard/audit",
    label: "Audit",
    icon: FileSearch,
    permissions: ["AUDIT_LOG_READ"],
  },
  {
    href: "/dashboard/notifications",
    label: "Notifications",
    icon: Bell,
    permissions: ["NOTIFICATION_READ_SELF", "NOTIFICATION_MANAGE"],
  },
  {
    href: "/dashboard/support",
    label: "Support",
    icon: LifeBuoy,
    permissions: [
      "SUPPORT_TICKET_CREATE",
      "SUPPORT_TICKET_READ_SELF",
      "SUPPORT_MANAGE",
    ],
  },
  {
    href: "/dashboard/media",
    label: "Media",
    icon: ImageIcon,
    permissions: ["MEDIA_UPLOAD", "MEDIA_MANAGE"],
  },
  {
    href: "/dashboard/admin",
    label: "Admin",
    icon: UserCog,
    permissions: ["USER_READ_ANY", "AUDIT_LOG_READ", "PLATFORM_ADMIN"],
  },
];

type DashboardShellProps = {
  children: React.ReactNode;
};

export function DashboardShell({ children }: DashboardShellProps) {
  const session = useRequiredSession();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: ["auth"] });
      router.push("/login");
    },
  });

  if (session.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-sm text-slate-500">
        Loading your workspace...
      </div>
    );
  }

  if (!session.user) {
    return null;
  }

  const visibleNavigation = navigation.filter(
    (item) =>
      item.permissions.length === 0 ||
      hasAnyPermission(session.permissions, item.permissions),
  );

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,var(--body-top)_0%,var(--body-mid)_40%,var(--body-bottom)_100%)]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:px-8">
        <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
          <Panel className="overflow-hidden p-3">
            <div className="rounded-[30px] border border-white/20 bg-[linear-gradient(135deg,rgba(var(--brand-panel-rgb),0.95)_0%,rgba(var(--brand-rgb),0.88)_100%)] p-4 text-[var(--brand-contrast)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_40px_rgba(var(--brand-rgb),0.16)]">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[22px] bg-white/14 text-lg font-bold tracking-[0.1em] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  {getInitials(session.user.fullName ?? session.user.firstName)}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xl font-semibold tracking-[-0.04em]">
                    {session.user.fullName ?? session.user.firstName ?? "Votege user"}
                  </div>
                  <div className="truncate text-sm text-white/78">
                    {session.user.email ?? session.user.username ?? session.user.role}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/12 pt-3">
                <div className="inline-flex min-w-0 items-center rounded-full bg-white/12 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/92">
                  {session.user.role.replaceAll("_", " ")}
                </div>
                <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-white/70" />
              </div>
            </div>

            <div className="space-y-2 px-1 py-3">
              {visibleNavigation.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                      isActive
                        ? "bg-[var(--brand)] text-[var(--brand-contrast)] shadow-[0_14px_32px_rgba(var(--brand-rgb),0.18)]"
                        : "text-slate-600 hover:bg-[var(--brand-soft)] hover:text-slate-950",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-black/6 px-1 pt-4">
              <Link
                href="/competitions"
                className="flex items-center justify-between rounded-2xl bg-[var(--brand-soft)] px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-white"
              >
                View public competitions
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Button
                variant="ghost"
                className="mt-2 w-full justify-start"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </Panel>
        </aside>

        <div className="space-y-6">
          <Panel tone="soft" className="space-y-4 lg:hidden">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Workspace
                </div>
                <div className="mt-2 truncate text-xl font-semibold tracking-[-0.04em] text-slate-950">
                  {session.user.fullName ?? session.user.firstName ?? "Votege user"}
                </div>
                <div className="truncate text-sm text-slate-500">
                  {session.user.email ?? session.user.username ?? session.user.role}
                </div>
              </div>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-panel)] text-base font-bold tracking-[0.14em] text-[var(--brand-contrast)]">
                {getInitials(session.user.fullName ?? session.user.firstName)}
              </div>
            </div>

            <div className="-mx-1 overflow-x-auto pb-1">
              <div className="flex min-w-max gap-2 px-1">
                {visibleNavigation.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition",
                        isActive
                          ? "bg-[#5F673D] text-white shadow-[0_14px_32px_rgba(95,103,61,0.18)]"
                          : "bg-white text-slate-700",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/competitions"
                className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-[#F2F0E7]"
              >
                View public competitions
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Button
                variant="ghost"
                className="w-full justify-start bg-white"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </Panel>

          <Panel tone="soft" className="hidden flex-wrap items-center justify-between gap-4 lg:flex">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                Workspace
              </div>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.05em] text-slate-950">
                Run competitions, voting, and audience growth from one place.
              </h1>
            </div>

            <div className="flex items-center gap-3 rounded-full bg-[#F4F2E9] px-4 py-2 text-sm text-slate-600">
              <Wallet className="h-4 w-4 text-[#5F673D]" />
              {session.user.role.replaceAll("_", " ")}
            </div>
          </Panel>

          {children}
        </div>
      </div>
    </div>
  );
}
