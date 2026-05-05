"use client";

import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info" | "warning";

export type ToastRecord = {
  id: string;
  title?: string;
  description: string;
  variant: ToastVariant;
  duration?: number;
};

type ToastInput = Omit<ToastRecord, "id"> & {
  id?: string;
};

type ToastState = {
  items: ToastRecord[];
  push: (toast: ToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
};

let toastCounter = 0;

function createToastId() {
  toastCounter += 1;
  return `votege-toast-${Date.now()}-${toastCounter}`;
}

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (toast) => {
    const id = toast.id ?? createToastId();
    set((state) => ({
      items: [...state.items, { ...toast, id }],
    }));
    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    })),
  clear: () => set({ items: [] }),
}));

export function getToastTitle(variant: ToastVariant) {
  switch (variant) {
    case "success":
      return "Success";
    case "error":
      return "Action needed";
    case "warning":
      return "Heads up";
    case "info":
    default:
      return "Update";
  }
}

export function inferToastVariant(message: string): ToastVariant {
  const value = message.toLowerCase();

  if (
    /fail|error|invalid|denied|could not|unable|unavailable|not found|only available|not active|not enabled|required|missing|closed|forbidden|paused|suspended/.test(
      value,
    )
  ) {
    return "error";
  }

  if (
    /warning|review|pending|queued for verification|reconnecting|waiting/.test(value)
  ) {
    return "warning";
  }

  if (
    /success|saved|created|updated|copied|sent|complete|submitted|approved|recorded|published|queued|synced|recomputed|resolved|revoked|assigned|uploaded|deleted/.test(
      value,
    )
  ) {
    return "success";
  }

  return "info";
}
