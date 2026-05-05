"use client";

import { type ChangeEvent, type ReactNode } from "react";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

type ManagedImageFieldShape = "portrait" | "cover" | "banner";

type ManagedImageFieldProps = {
  title: string;
  description: string;
  previewUrl?: string | null;
  shape: ManagedImageFieldShape;
  uploading?: boolean;
  providerLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  helperChip?: string;
  helperNote?: ReactNode;
  actionLabel?: string;
  replaceLabel?: string;
  onSelectFile: (file: File) => Promise<void> | void;
  onRemove?: () => void;
};

const shapeMeta: Record<
  ManagedImageFieldShape,
  {
    aspectClass: string;
    defaultChip: string;
    defaultEmptyTitle: string;
    defaultEmptyDescription: string;
  }
> = {
  portrait: {
    aspectClass: "aspect-[0.9/1.1]",
    defaultChip: "Portrait headshot",
    defaultEmptyTitle: "No portrait uploaded yet",
    defaultEmptyDescription:
      "Use a clear, front-facing photo for contestant cards and profile sections.",
  },
  cover: {
    aspectClass: "aspect-[1.45/1]",
    defaultChip: "Wide cover",
    defaultEmptyTitle: "No cover uploaded yet",
    defaultEmptyDescription:
      "Use a wide visual that can frame the contestant story across hero sections.",
  },
  banner: {
    aspectClass: "aspect-[1.45/1]",
    defaultChip: "Hero banner",
    defaultEmptyTitle: "No banner uploaded yet",
    defaultEmptyDescription:
      "Use a sharp poster or branded hero image for public competition discovery.",
  },
};

export function ManagedImageField({
  title,
  description,
  previewUrl,
  shape,
  uploading = false,
  providerLabel,
  emptyTitle,
  emptyDescription,
  helperChip,
  helperNote,
  actionLabel = "Upload image",
  replaceLabel = "Replace image",
  onSelectFile,
  onRemove,
}: ManagedImageFieldProps) {
  const meta = shapeMeta[shape];

  const handleFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      await onSelectFile(file);
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div className="rounded-[24px] border border-dashed border-[#5F673D]/24 bg-[#F8F6EF] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-950">
            <ImagePlus className="h-4 w-4 text-[#5F673D]" />
            {title}
            <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5F673D] shadow-[0_10px_24px_rgba(29,33,20,0.06)]">
              {helperChip || meta.defaultChip}
            </span>
          </div>
          <div className="mt-2 text-sm leading-7 text-slate-500">{description}</div>
          {providerLabel ? (
            <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
              Uploads routed through {providerLabel}
            </div>
          ) : null}
        </div>
        {uploading ? (
          <div className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-[0_12px_24px_rgba(29,33,20,0.08)]">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Uploading
          </div>
        ) : null}
      </div>

      <div className="mt-4 overflow-hidden rounded-[22px] border border-black/6 bg-white">
        <div className={`relative ${meta.aspectClass}`}>
          {previewUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.02),rgba(17,24,39,0.06)_45%,rgba(17,24,39,0.14)_100%)]" />
            </>
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.52),transparent_26%),linear-gradient(135deg,#F5F1E6_0%,#EFE6D1_100%)] px-6 text-center">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  {emptyTitle || meta.defaultEmptyTitle}
                </div>
                <div className="mt-2 text-sm leading-6 text-slate-500">
                  {emptyDescription || meta.defaultEmptyDescription}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {helperNote ? (
        <div className="mt-3 rounded-[18px] bg-white/82 px-3.5 py-3 text-sm leading-6 text-slate-600">
          {helperNote}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <label className="inline-flex cursor-pointer items-center rounded-full bg-[#5F673D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_14px_32px_rgba(95,103,61,0.22)]">
          {previewUrl ? replaceLabel : actionLabel}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelection}
            disabled={uploading}
          />
        </label>
        {previewUrl && onRemove ? (
          <Button variant="secondary" onClick={onRemove}>
            <Trash2 className="h-4 w-4" />
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}
