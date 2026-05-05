import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

export function Button({
  className,
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-55",
        variant === "primary" &&
          "bg-[var(--brand)] text-[var(--brand-contrast)] shadow-[0_14px_32px_rgba(var(--brand-rgb),0.22)] hover:bg-[var(--brand-hover)]",
        variant === "secondary" &&
          "border border-black/8 bg-white/86 text-slate-900 hover:border-[rgba(var(--brand-rgb),0.25)] hover:bg-white",
        variant === "ghost" &&
          "bg-transparent text-slate-700 hover:bg-[var(--brand-soft)]",
        variant === "danger" &&
          "bg-[#8A3B2E] text-white shadow-[0_14px_32px_rgba(138,59,46,0.18)] hover:bg-[#763226]",
        className,
      )}
      {...props}
    />
  );
}
