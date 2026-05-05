"use client";

import { cn } from "@/lib/utils";

type WorkspaceTabItem = {
  value: string;
  label: string;
  hint?: string;
};

type WorkspaceTabsProps = {
  items: WorkspaceTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

export function WorkspaceTabs({
  items,
  value,
  onValueChange,
  className,
}: WorkspaceTabsProps) {
  return (
    <div
      className={cn(
        "rounded-[28px] border border-black/6 bg-white/72 p-2 backdrop-blur-xl",
        className,
      )}
    >
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const active = item.value === value;

          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onValueChange(item.value)}
              className={cn(
                "rounded-full px-4 py-2.5 text-sm font-semibold transition",
                active
                  ? "bg-[var(--brand)] text-[var(--brand-contrast)] shadow-[0_16px_34px_rgba(var(--brand-rgb),0.22)]"
                  : "bg-[var(--brand-soft)] text-slate-700 hover:bg-[var(--brand-soft-hover)]",
              )}
              title={item.hint}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
