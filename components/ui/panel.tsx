import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type PanelProps = HTMLAttributes<HTMLDivElement> & {
  tone?: "default" | "soft";
};

export function Panel({
  className,
  tone = "default",
  ...props
}: PanelProps) {
  return (
    <div
      className={cn(
        "rounded-[28px] border p-5 shadow-[0_20px_52px_rgba(29,33,20,0.08)] sm:p-6",
        tone === "default"
          ? "border-black/6 bg-[var(--surface-card)]"
          : "border-white/80 bg-[var(--surface-soft-card)] backdrop-blur-xl",
        className,
      )}
      {...props}
    />
  );
}
