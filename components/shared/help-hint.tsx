"use client";

import { useId } from "react";
import { CircleHelp } from "lucide-react";

import { cn } from "@/lib/utils";

type HelpHintProps = {
  label: string;
  help: string;
  className?: string;
};

export function HelpHint({ label, help, className }: HelpHintProps) {
  const tooltipId = useId();

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </span>
      <div className="group relative inline-flex">
        <button
          type="button"
          aria-label={`Help for ${label}`}
          aria-describedby={tooltipId}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-black/8 bg-white text-slate-400 transition hover:border-[rgba(var(--brand-rgb),0.24)] hover:text-[var(--brand)] focus-visible:border-[rgba(var(--brand-rgb),0.24)] focus-visible:text-[var(--brand)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[rgba(var(--brand-rgb),0.12)]"
        >
          <CircleHelp className="h-3.5 w-3.5" />
        </button>
        <div
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none absolute left-0 top-full z-30 mt-2 w-64 max-w-[min(20rem,calc(100vw-3rem))] rounded-[18px] border border-black/8 bg-white/96 px-3.5 py-3 text-xs leading-6 text-slate-600 opacity-0 shadow-[0_20px_45px_rgba(15,23,42,0.12)] transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
        >
          {help}
        </div>
      </div>
    </div>
  );
}
