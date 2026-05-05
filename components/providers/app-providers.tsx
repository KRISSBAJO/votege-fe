"use client";

import { useState } from "react";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { SiteThemeProvider } from "@/components/providers/site-theme-provider";
import { ToastViewport } from "@/components/ui/toast-viewport";
import { ApiClientError } from "@/lib/api/client";

type AppProvidersProps = {
  children: React.ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache(),
        mutationCache: new MutationCache(),
        defaultOptions: {
          queries: {
            retry(failureCount, error) {
              if (
                error instanceof ApiClientError &&
                error.status &&
                error.status < 500
              ) {
                return false;
              }

              return failureCount < 1;
            },
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry(failureCount, error) {
              if (
                error instanceof ApiClientError &&
                error.status &&
                error.status < 500
              ) {
                return false;
              }

              return failureCount < 1;
            },
          },
        },
      }),
  );

  return (
    <SiteThemeProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <ToastViewport />
      </QueryClientProvider>
    </SiteThemeProvider>
  );
}
