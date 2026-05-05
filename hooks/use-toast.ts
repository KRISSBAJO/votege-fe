"use client";

import { useMemo } from "react";

import {
  getToastTitle,
  type ToastRecord,
  type ToastVariant,
  useToastStore,
} from "@/lib/toast-store";

type ToastPayload = {
  title?: string;
  description: string;
  variant?: ToastVariant;
  duration?: number;
};

export function useAppToast() {
  const push = useToastStore((state) => state.push);
  const dismiss = useToastStore((state) => state.dismiss);

  return useMemo(
    () => ({
      show(payload: ToastPayload) {
        return push({
          ...payload,
          title: payload.title ?? getToastTitle(payload.variant ?? "info"),
          variant: payload.variant ?? "info",
        });
      },
      success(description: string, title = getToastTitle("success")) {
        return push({ title, description, variant: "success" });
      },
      error(description: string, title = getToastTitle("error")) {
        return push({ title, description, variant: "error" });
      },
      info(description: string, title = getToastTitle("info")) {
        return push({ title, description, variant: "info" });
      },
      warning(description: string, title = getToastTitle("warning")) {
        return push({ title, description, variant: "warning" });
      },
      dismiss,
    }),
    [dismiss, push],
  );
}

export type AppToast = ToastRecord;
