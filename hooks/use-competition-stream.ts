"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { buildApiUrl } from "@/lib/api/client";

export type CompetitionStreamSnapshot = {
  competitionId?: string;
  connectionState: "connecting" | "live" | "offline";
  connectedAt: string | null;
  lastEventType: string | null;
  lastEventAt: string | null;
  eventCount: number;
  reconnectCount: number;
  freshness: "idle" | "fresh" | "stale";
  lastSignalAt: string | null;
  isRecovering: boolean;
};

const realtimeEventTypes = [
  "competition.snapshot",
  "leaderboard.snapshot",
  "competition.status_changed",
  "competition.updated",
  "leaderboard.updated",
  "vote.recorded",
  "vote.reversed",
];

const STALE_AFTER_MS = 75_000;

function deriveFreshness(
  connectionState: CompetitionStreamSnapshot["connectionState"],
  lastEventAt: string | null,
  connectedAt: string | null,
) {
  if (connectionState === "offline") {
    return "idle" as const;
  }

  const lastSignalAt = lastEventAt ?? connectedAt;
  if (!lastSignalAt) {
    return "idle" as const;
  }

  const signalDate = new Date(lastSignalAt);
  if (Number.isNaN(signalDate.getTime())) {
    return "idle" as const;
  }

  return Date.now() - signalDate.getTime() > STALE_AFTER_MS
    ? ("stale" as const)
    : ("fresh" as const);
}

function buildSnapshot(
  streamState: Omit<CompetitionStreamSnapshot, "freshness" | "lastSignalAt" | "isRecovering">,
): CompetitionStreamSnapshot {
  const freshness = deriveFreshness(
    streamState.connectionState,
    streamState.lastEventAt,
    streamState.connectedAt,
  );

  return {
    ...streamState,
    freshness,
    lastSignalAt: streamState.lastEventAt ?? streamState.connectedAt,
    isRecovering:
      streamState.connectionState === "connecting" && streamState.reconnectCount > 0,
  };
}

export function useCompetitionStream(
  competitionId: string | undefined,
  enabled = true,
) {
  const queryClient = useQueryClient();
  const [, setClockTick] = useState(0);
  const [streamState, setStreamState] = useState<
    Omit<CompetitionStreamSnapshot, "freshness" | "lastSignalAt" | "isRecovering">
  >({
    competitionId: undefined,
    connectionState: enabled && competitionId ? "connecting" : "offline",
    connectedAt: null,
    lastEventType: null,
    lastEventAt: null,
    eventCount: 0,
    reconnectCount: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const interval = window.setInterval(() => {
      setClockTick(Date.now());
    }, 15_000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!competitionId || !enabled || typeof window === "undefined") {
      return;
    }

    const source = new EventSource(
      buildApiUrl(`/realtime/competitions/${competitionId}/stream`),
      { withCredentials: true },
    );

    const refreshCompetitionData = (event?: MessageEvent<string>) => {
      const lastEventAt = new Date().toISOString();

      setStreamState((current) => ({
        competitionId,
        connectionState: "live",
        connectedAt: current.connectedAt ?? lastEventAt,
        lastEventType: event?.type || "message",
        lastEventAt,
        eventCount: current.eventCount + 1,
        reconnectCount: current.reconnectCount,
      }));
      void queryClient.invalidateQueries({
        queryKey: ["competitions", "detail", competitionId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["contestants", competitionId, "public"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["leaderboard", competitionId],
      });
    };

    source.onopen = () => {
      setStreamState((current) => ({
        competitionId,
        connectionState: "live",
        connectedAt: current.connectedAt ?? new Date().toISOString(),
        lastEventType: current.lastEventType,
        lastEventAt: current.lastEventAt,
        eventCount: current.eventCount,
        reconnectCount: current.reconnectCount,
      }));
    };
    source.onmessage = refreshCompetitionData;
    source.onerror = () => {
      setStreamState((current) => ({
        competitionId,
        connectionState: window.navigator.onLine ? "connecting" : "offline",
        connectedAt: current.connectedAt,
        lastEventType: current.lastEventType,
        lastEventAt: current.lastEventAt,
        eventCount: current.eventCount,
        reconnectCount: current.reconnectCount + 1,
      }));
    };
    for (const eventType of realtimeEventTypes) {
      source.addEventListener(eventType, refreshCompetitionData);
    }

    const handleOffline = () => {
      setStreamState((current) => ({
        ...current,
        competitionId,
        connectionState: "offline",
      }));
    };

    const handleOnline = () => {
      setStreamState((current) => ({
        ...current,
        competitionId,
        connectionState: current.connectedAt ? "connecting" : "connecting",
      }));
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      source.close();
    };
  }, [competitionId, enabled, queryClient]);

  if (!competitionId || !enabled) {
    return buildSnapshot({
      competitionId: undefined,
      connectionState: "offline" as const,
      connectedAt: null,
      lastEventType: null,
      lastEventAt: null,
      eventCount: 0,
      reconnectCount: 0,
    });
  }

  if (streamState.competitionId !== competitionId) {
    return buildSnapshot({
      competitionId,
      connectionState: "connecting" as const,
      connectedAt: null,
      lastEventType: null,
      lastEventAt: null,
      eventCount: 0,
      reconnectCount: streamState.reconnectCount,
    });
  }

  return buildSnapshot(streamState);
}
