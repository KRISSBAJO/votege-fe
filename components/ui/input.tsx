import { forwardRef, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          "w-full rounded-2xl border border-black/8 bg-[var(--surface-input)] px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[rgba(var(--brand-rgb),0.35)] focus:ring-4 focus:ring-[rgba(var(--brand-rgb),0.10)]",
          className,
        )}
        {...props}
      />
    );
  },
);
