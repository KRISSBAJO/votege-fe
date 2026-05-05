import { cn } from "@/lib/utils";

type StatusBadgeProps = {
  value: string;
  className?: string;
};

export function StatusBadge({ value, className }: StatusBadgeProps) {
  const normalized = value.toUpperCase();

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]",
        normalized.includes("OPEN") &&
          "bg-[rgba(var(--brand-rgb),0.12)] text-[var(--brand-text)]",
        normalized.includes("APPROVED") &&
          "bg-[rgba(var(--brand-rgb),0.12)] text-[var(--brand-text)]",
        normalized.includes("PAID") &&
          "bg-[#B88C2A]/14 text-[#866112]",
        normalized.includes("PENDING") &&
          "bg-slate-200 text-slate-600",
        normalized.includes("REVIEW") &&
          "bg-[#F4E8C1] text-[#7C5A13]",
        normalized.includes("REJECTED") &&
          "bg-[#E7C1B9] text-[#893C31]",
        normalized.includes("FAILED") &&
          "bg-[#E7C1B9] text-[#893C31]",
        normalized.includes("CANCELLED") &&
          "bg-[#E7C1B9] text-[#893C31]",
        normalized.includes("FLAGGED") &&
          "bg-[#F4E8C1] text-[#7C5A13]",
        normalized.includes("DRAFT") &&
          "bg-white text-slate-500 ring-1 ring-black/8",
        className,
      )}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}
