import type { CompetitionSummary } from "@/lib/api/contracts";
import type { BrowserGeoContext } from "@/hooks/use-browser-geo";

export type CompetitionQuickFilter =
  | "ALL"
  | "VOTING_OPEN"
  | "REGISTRATION_OPEN"
  | "JUDGING_OPEN"
  | "COMPLETED"
  | "SCHEDULED";

export type CompetitionGeoFilter =
  | "ALL"
  | "MY_TIMEZONE_REGION"
  | "MY_LANGUAGE"
  | "MY_CURRENCY";

export type CompetitionSortOption =
  | "BEST_MATCH"
  | "UPDATED_DESC"
  | "TITLE_ASC"
  | "NEWEST"
  | "VOTING_END_SOON"
  | "REGISTRATION_END_SOON";

export function getCompetitionStage(competition: CompetitionSummary) {
  switch (competition.status) {
    case "VOTING_OPEN":
    case "VOTING_PAUSED":
    case "VOTING_CLOSED":
      return "Voting";
    case "REGISTRATION_OPEN":
    case "REGISTRATION_CLOSED":
      return "Registration";
    case "JUDGING_OPEN":
    case "JUDGING_CLOSED":
      return "Judging";
    case "COMPLETED":
      return "Completed";
    case "SCHEDULED":
      return "Scheduled";
    case "ARCHIVED":
      return "Archived";
    case "CANCELLED":
      return "Cancelled";
    default:
      return "Draft";
  }
}

export function matchesQuickFilter(
  competition: CompetitionSummary,
  quickFilter: CompetitionQuickFilter,
) {
  if (quickFilter === "ALL") {
    return true;
  }

  return competition.status === quickFilter;
}

export function getCompetitionTimeZoneRegion(competition: CompetitionSummary) {
  return competition.timezone.split("/")[0]?.replaceAll("_", " ") || "UTC";
}

export function getCompetitionLanguage(competition: CompetitionSummary) {
  return competition.locale?.split(/[-_]/)[0]?.toLowerCase() || null;
}

export function getGeoMatchLabels(
  competition: CompetitionSummary,
  geo: BrowserGeoContext,
) {
  const labels: string[] = [];

  if (getCompetitionTimeZoneRegion(competition) === geo.timeZoneRegion) {
    labels.push("Same timezone region");
  }

  if (getCompetitionLanguage(competition) === geo.language) {
    labels.push("Local language");
  }

  if (geo.guessedCurrency && competition.currency === geo.guessedCurrency) {
    labels.push("Local currency");
  }

  return labels;
}

export function matchesGeoFilter(
  competition: CompetitionSummary,
  geo: BrowserGeoContext,
  geoFilter: CompetitionGeoFilter,
) {
  if (geoFilter === "ALL") {
    return true;
  }

  if (geoFilter === "MY_TIMEZONE_REGION") {
    return getCompetitionTimeZoneRegion(competition) === geo.timeZoneRegion;
  }

  if (geoFilter === "MY_LANGUAGE") {
    return getCompetitionLanguage(competition) === geo.language;
  }

  if (geoFilter === "MY_CURRENCY") {
    return Boolean(geo.guessedCurrency && competition.currency === geo.guessedCurrency);
  }

  return true;
}

export function getCompetitionWindowLabel(competition: CompetitionSummary) {
  if (competition.status === "VOTING_OPEN") {
    return competition.votingEndAt ? "Voting closes soon" : "Voting is live";
  }

  if (competition.status === "REGISTRATION_OPEN") {
    return competition.registrationEndAt
      ? "Registration closes soon"
      : "Registration is live";
  }

  if (competition.status === "JUDGING_OPEN") {
    return competition.judgingEndAt ? "Judging closes soon" : "Judging is live";
  }

  if (competition.status === "SCHEDULED") {
    return competition.votingStartAt ? "Upcoming voting window" : "Upcoming program";
  }

  if (competition.status === "COMPLETED") {
    return "Results published";
  }

  return getCompetitionStage(competition);
}

function toTimestamp(value?: string | null) {
  if (!value) {
    return Number.POSITIVE_INFINITY;
  }

  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

export function getBestMatchScore(
  competition: CompetitionSummary,
  geo: BrowserGeoContext,
) {
  let score = 0;

  if (competition.status === "VOTING_OPEN") score += 40;
  if (competition.status === "REGISTRATION_OPEN") score += 30;
  if (competition.status === "SCHEDULED") score += 16;
  if (competition.status === "JUDGING_OPEN") score += 14;
  if (competition.visibility === "PUBLIC") score += 12;

  if (getCompetitionTimeZoneRegion(competition) === geo.timeZoneRegion) {
    score += 20;
  }

  if (getCompetitionLanguage(competition) === geo.language) {
    score += 10;
  }

  if (geo.guessedCurrency && competition.currency === geo.guessedCurrency) {
    score += 8;
  }

  score += Math.max(
    0,
    6 - Math.floor((Date.now() - new Date(competition.updatedAt).getTime()) / 86400000),
  );

  return score;
}

export function sortCompetitions(
  competitions: CompetitionSummary[],
  sortBy: CompetitionSortOption,
  geo: BrowserGeoContext,
) {
  return [...competitions].sort((left, right) => {
    if (sortBy === "TITLE_ASC") {
      return left.title.localeCompare(right.title);
    }

    if (sortBy === "NEWEST") {
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    }

    if (sortBy === "UPDATED_DESC") {
      return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
    }

    if (sortBy === "VOTING_END_SOON") {
      return toTimestamp(left.votingEndAt) - toTimestamp(right.votingEndAt);
    }

    if (sortBy === "REGISTRATION_END_SOON") {
      return toTimestamp(left.registrationEndAt) - toTimestamp(right.registrationEndAt);
    }

    return getBestMatchScore(right, geo) - getBestMatchScore(left, geo);
  });
}
