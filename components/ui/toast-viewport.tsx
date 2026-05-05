"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";

import { type ToastRecord, useToastStore } from "@/lib/toast-store";
import { cn } from "@/lib/utils";

const toneStyles: Record<ToastRecord["variant"], string> = {
  success:
    "border-[#8E9B4D] bg-[linear-gradient(135deg,#5F673D,#7A7F44)] text-white shadow-[0_24px_48px_rgba(95,103,61,0.28)]",
  error:
    "border-[#C76B57] bg-[linear-gradient(135deg,#7E342B,#B45442)] text-white shadow-[0_24px_48px_rgba(126,52,43,0.3)]",
  warning:
    "border-[#D6B45D] bg-[linear-gradient(135deg,#806524,#B68B32)] text-white shadow-[0_24px_48px_rgba(128,101,36,0.28)]",
  info:
    "border-[#DCCF9C] bg-[linear-gradient(135deg,#182333,#2E4157)] text-white shadow-[0_24px_48px_rgba(24,35,51,0.3)]",
};

const toneIcons: Record<ToastRecord["variant"], typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: TriangleAlert,
  info: Info,
};

function ToastCard({ toast }: { toast: ToastRecord }) {
  const dismiss = useToastStore((state) => state.dismiss);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      dismiss(toast.id);
    }, toast.duration ?? 5200);

    return () => window.clearTimeout(timeout);
  }, [dismiss, toast.duration, toast.id]);

  const Icon = toneIcons[toast.variant];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -14, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "pointer-events-auto relative overflow-hidden rounded-[24px] border px-4 py-4 backdrop-blur-xl",
        toneStyles[toast.variant],
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-full bg-white/14 p-2">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          {toast.title ? (
            <div className="text-sm font-semibold tracking-[-0.02em]">
              {toast.title}
            </div>
          ) : null}
          <p className="mt-1 text-sm leading-6 text-white/88">{toast.description}</p>
        </div>
        <button
          type="button"
          onClick={() => dismiss(toast.id)}
          className="rounded-full bg-white/10 p-1.5 text-white/82 transition hover:bg-white/18 hover:text-white"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20" />
    </motion.div>
  );
}

export function ToastViewport() {
  const items = useToastStore((state) => state.items);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[120] flex justify-center px-4 sm:top-6 sm:justify-end sm:px-6">
      <div className="flex w-full max-w-[380px] flex-col gap-3">
        <AnimatePresence initial={false}>
          {items.map((toast) => (
            <ToastCard key={toast.id} toast={toast} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
