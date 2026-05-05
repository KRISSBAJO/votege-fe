import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="rounded-[24px] border border-dashed border-black/10 bg-white/55 px-5 py-8 text-center">
      <div className="text-lg font-semibold tracking-[-0.03em] text-slate-950">
        {title}
      </div>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-slate-500">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
