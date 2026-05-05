"use client";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type PaginationControlsProps = {
  count: number;
  skip: number;
  take: number;
  onPageChange: (nextSkip: number) => void;
  onPageSizeChange?: (nextTake: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  className?: string;
};

export function PaginationControls({
  count,
  skip,
  take,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [12, 20, 24, 48],
  itemLabel = "results",
  className,
}: PaginationControlsProps) {
  const safeTake = Math.max(1, take);
  const totalPages = Math.max(1, Math.ceil(count / safeTake));
  const currentPage = Math.min(totalPages, Math.floor(skip / safeTake) + 1);
  const start = count === 0 ? 0 : skip + 1;
  const end = count === 0 ? 0 : Math.min(skip + safeTake, count);
  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-black/6 bg-[#F7F5ED] px-4 py-3",
        className,
      )}
    >
      <div className="text-sm text-slate-600">
        Showing{" "}
        <span className="font-semibold text-slate-950">
          {start}-{end}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-slate-950">{count}</span> {itemLabel}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onPageSizeChange ? (
          <Select
            value={String(safeTake)}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="min-w-[110px]"
          >
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option} / page
              </option>
            ))}
          </Select>
        ) : null}

        <div className="rounded-full bg-white px-3 py-2 text-sm font-medium text-slate-600">
          Page {currentPage} of {totalPages}
        </div>

        <Button
          variant="secondary"
          onClick={() => onPageChange(Math.max(0, skip - safeTake))}
          disabled={!canGoPrevious}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          onClick={() => onPageChange(skip + safeTake)}
          disabled={!canGoNext}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
