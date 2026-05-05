import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(
  value?: string | Date | null,
  options?: Intl.DateTimeFormatOptions,
) {
  if (!value) {
    return "Not set";
  }

  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatRelativeTime(value?: string | Date | null) {
  if (!value) {
    return "just now";
  }

  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "just now";
  }

  const diffMs = date.getTime() - Date.now();
  const absDiffMs = Math.abs(diffMs);

  if (absDiffMs < 60_000) {
    return "just now";
  }

  const units = [
    { unit: "day", value: 86_400_000 },
    { unit: "hour", value: 3_600_000 },
    { unit: "minute", value: 60_000 },
  ] as const;

  const match = units.find(({ value }) => absDiffMs >= value) ?? units.at(-1)!;
  const delta = Math.round(diffMs / match.value);

  return new Intl.RelativeTimeFormat("en", {
    numeric: "auto",
  }).format(delta, match.unit);
}

export function formatCurrency(
  value?: number | string | null,
  currency = "USD",
) {
  const amount =
    typeof value === "string" ? Number.parseFloat(value) : Number(value ?? 0);

  if (!Number.isFinite(amount)) {
    return `${currency} --`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactNumber(value?: number | null) {
  if (!Number.isFinite(value ?? NaN)) {
    return "0";
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value ?? 0);
}

export function formatFileSize(value?: number | null) {
  if (!Number.isFinite(value ?? NaN) || !value) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function getInitials(value?: string | null) {
  if (!value) {
    return "VG";
  }

  const parts = value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) {
    return "VG";
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}
