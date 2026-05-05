import type { ReactNode } from "react";

import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

type WorkspaceHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  badges?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
};

export function WorkspaceHero({
  eyebrow,
  title,
  description,
  badges,
  actions,
  aside,
  children,
  className,
  titleClassName,
  descriptionClassName,
}: WorkspaceHeroProps) {
  return (
    <Panel tone="soft" className={cn("overflow-hidden rounded-[34px]", className)}>
      <div
        className={cn(
          "grid items-start gap-6",
          aside ? "xl:grid-cols-[minmax(0,1.1fr)_360px]" : "",
        )}
      >
        <div>
          {badges ? <div className="flex flex-wrap items-center gap-3">{badges}</div> : null}

          <div className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            {eyebrow}
          </div>
          <h2
            className={cn(
              "font-display mt-3 text-[clamp(2.3rem,4.2vw,4.2rem)] font-bold leading-[0.95] tracking-[-0.08em] text-slate-950",
              titleClassName,
            )}
          >
            {title}
          </h2>
          <p
            className={cn(
              "mt-4 max-w-3xl text-base leading-8 text-slate-600",
              descriptionClassName,
            )}
          >
            {description}
          </p>

          {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
          {children ? <div className="mt-6">{children}</div> : null}
        </div>

        {aside ? <div className="space-y-4 rounded-[28px] border border-black/6 bg-white/82 p-4">{aside}</div> : null}
      </div>
    </Panel>
  );
}

type WorkspaceStatCardProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
};

export function WorkspaceStatCard({
  label,
  value,
  hint,
  className,
}: WorkspaceStatCardProps) {
  return (
    <div className={cn("rounded-[22px] border border-black/6 px-4 py-4", className)}>
      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
        {label}
      </div>
      <div className="font-display mt-3 text-3xl font-bold tracking-[-0.06em] text-slate-950">
        {value}
      </div>
      {hint ? <div className="mt-2 text-sm text-slate-500">{hint}</div> : null}
    </div>
  );
}
