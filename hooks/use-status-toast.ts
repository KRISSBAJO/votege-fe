"use client";

import { useEffect, useRef } from "react";

import {
  getToastTitle,
  inferToastVariant,
  type ToastVariant,
} from "@/lib/toast-store";
import { useAppToast } from "@/hooks/use-toast";

type UseStatusToastOptions = {
  enabled?: boolean;
  title?: string;
  variant?: ToastVariant;
};

export function useStatusToast(
  message: string | null | undefined,
  options: UseStatusToastOptions = {},
) {
  const toast = useAppToast();
  const lastMessageRef = useRef<string | null>(null);

  useEffect(() => {
    if (!message) {
      lastMessageRef.current = null;
      return;
    }

    if (options.enabled === false || lastMessageRef.current === message) {
      return;
    }

    const variant = options.variant ?? inferToastVariant(message);
    toast.show({
      title: options.title ?? getToastTitle(variant),
      description: message,
      variant,
    });
    lastMessageRef.current = message;
  }, [message, options.enabled, options.title, options.variant, toast]);
}
