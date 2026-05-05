"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { authApi } from "@/lib/api";
import { ApiClientError } from "@/lib/api/client";

export function useOptionalSession() {
  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: authApi.me,
    retry: false,
    staleTime: 60_000,
  });

  const permissionsQuery = useQuery({
    queryKey: ["auth", "permissions"],
    queryFn: authApi.permissions,
    enabled: meQuery.isSuccess,
    retry: false,
    staleTime: 60_000,
  });

  const error = meQuery.error ?? permissionsQuery.error ?? null;
  const permissions = permissionsQuery.data?.permissions ?? [];

  return {
    user: meQuery.data ?? null,
    permissions,
    permissionSnapshot: permissionsQuery.data ?? null,
    isAuthenticated: meQuery.isSuccess,
    isLoading: meQuery.isPending || permissionsQuery.isPending,
    isError: meQuery.isError || permissionsQuery.isError,
    error,
    hasPermission(permission: string) {
      return permissions.includes(permission);
    },
  };
}

export function useRequiredSession() {
  const session = useOptionalSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (
      session.error instanceof ApiClientError &&
      session.error.status === 401
    ) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [pathname, router, session.error]);

  return session;
}
