"use client";

import { Activity, Radio, RefreshCcw, WifiOff } from "lucide-react";

import type { CompetitionStreamSnapshot } from "@/hooks/use-competition-stream";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";

type LiveStatusPanelProps = {
  stream: CompetitionStreamSnapshot;
  title?: string;
  description?: string;
  className?: string;
  compact?: boolean;
};

function getStateTone(stream: CompetitionStreamSnapshot) {
  if (stream.connectionState === "live" && stream.freshness === "fresh") {
    return {
      badge: "bg-[#E6F3E5] text-[#365227]",
      panel: "border-[#D6E8D3] bg-[#FBFDF9]",
      icon: Radio,
      label: "Live and fresh",
      note: stream.lastSignalAt
        ? `Last signal ${formatRelativeTime(stream.lastSignalAt)}.`
        : "Stream is connected and waiting for its first event.",
    };
  }

  if (stream.connectionState === "connecting") {
    return {
      badge: "bg-[#F4F0E0] text-[#6B6738]",
      panel: "border-[#E9DFBF] bg-[#FCFAF2]",
      icon: RefreshCcw,
      label: stream.isRecovering ? "Reconnecting" : "Connecting",
      note: stream.reconnectCount
        ? `Recovered ${stream.reconnectCount} time${stream.reconnectCount === 1 ? "" : "s"} so far.`
        : "Opening the event stream now.",
    };
  }

  if (stream.freshness === "stale") {
    return {
      badge: "bg-[#F8F0D8] text-[#7B6422]",
      panel: "border-[#F0E1B4] bg-[#FFFCF3]",
      icon: Activity,
      label: "Connected, waiting",
      note: stream.lastSignalAt
        ? `No fresh events since ${formatRelativeTime(stream.lastSignalAt)}.`
        : "No live event has reached this page yet.",
    };
  }

  return {
    badge: "bg-[#F3E5E1] text-[#8A3B2E]",
    panel: "border-[#EBCDC6] bg-[#FFF9F8]",
    icon: WifiOff,
    label: "Offline",
    note: stream.lastSignalAt
      ? `Last live signal was ${formatRelativeTime(stream.lastSignalAt)}.`
      : "The page is currently disconnected from live events.",
  };
}

export function LiveStatusPanel({
  stream,
  title = "Live competition state",
  description = "Realtime vote, leaderboard, and lifecycle signals for this workspace.",
  className,
  compact = false,
}: LiveStatusPanelProps) {
  const tone = getStateTone(stream);
  const Icon = tone.icon;

  return (
    <div
      className={cn(
        "rounded-[24px] border px-4 py-4 shadow-[0_14px_36px_rgba(29,33,20,0.06)]",
        tone.panel,
        compact ? "space-y-3" : "space-y-4",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
            {title}
          </div>
          <p
            className={cn(
              "mt-2 max-w-xl text-sm leading-6 text-slate-600",
              compact && "text-[13px] leading-5.5",
            )}
          >
            {description}
          </p>
        </div>

        <div
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.22em]",
            tone.badge,
          )}
        >
          <Icon className={cn("h-3.5 w-3.5", stream.connectionState === "connecting" && "animate-spin")} />
          {tone.label}
        </div>
      </div>

      <div className={cn("grid gap-3 sm:grid-cols-3", compact && "gap-2")}>
        <div className={cn("rounded-[18px] bg-white/72 px-3 py-3", compact && "px-2.5 py-2.5")}>
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Last event
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-900">
            {stream.lastEventType
              ? stream.lastEventType.replaceAll(".", " ").replaceAll("_", " ")
              : "No event yet"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {stream.lastEventAt ? formatDate(stream.lastEventAt) : "Waiting for activity"}
          </div>
        </div>

        <div className={cn("rounded-[18px] bg-white/72 px-3 py-3", compact && "px-2.5 py-2.5")}>
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Event volume
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-900">
            {stream.eventCount} stream events
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {stream.reconnectCount} reconnect{stream.reconnectCount === 1 ? "" : "s"}
          </div>
        </div>

        <div className={cn("rounded-[18px] bg-white/72 px-3 py-3", compact && "px-2.5 py-2.5")}>
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Freshness
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-900">
            {stream.freshness === "fresh"
              ? "Fresh"
              : stream.freshness === "stale"
                ? "Stale"
                : "Idle"}
          </div>
          <div className="mt-1 text-xs text-slate-500">{tone.note}</div>
        </div>
      </div>
    </div>
  );
}
