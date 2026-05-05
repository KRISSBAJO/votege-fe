import { forwardRef, type SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        "w-full rounded-2xl border border-black/8 bg-[var(--surface-input)] px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[rgba(var(--brand-rgb),0.35)] focus:ring-4 focus:ring-[rgba(var(--brand-rgb),0.10)]",
        className,
      )}
      {...props}
    />
  );
});
