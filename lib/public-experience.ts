import type {
  CompetitionStatus,
  ResultsVisibility,
  VotePackage,
} from "@/lib/api/contracts";

export type MerchandisedVotePackage = VotePackage & {
  totalVotes: number;
  costPerVote: number | null;
  badge: string;
  badgeTone: string;
  merchandisingCopy: string;
};

export function buildMerchandisedPackages(votePackages: VotePackage[]) {
  const packagesWithValue = votePackages.map((votePackage) => {
    const totalVotes = votePackage.votes + votePackage.bonusVotes;
    const price = Number(votePackage.price);
    const costPerVote =
      Number.isFinite(price) && totalVotes > 0 ? price / totalVotes : null;

    return {
      ...votePackage,
      totalVotes,
      costPerVote,
      badge: "Support bundle",
      badgeTone: "bg-[#F4F2E8] text-slate-700",
      merchandisingCopy:
        votePackage.description ||
        `${totalVotes} total votes ready for this competition.`,
    } satisfies MerchandisedVotePackage;
  });

  const bestValueId = [...packagesWithValue]
    .filter((item) => item.costPerVote !== null)
    .sort(
      (left, right) =>
        (left.costPerVote ?? Number.POSITIVE_INFINITY) -
        (right.costPerVote ?? Number.POSITIVE_INFINITY),
    )[0]?.id;
  const smallestPackageId = [...packagesWithValue].sort(
    (left, right) => left.totalVotes - right.totalVotes,
  )[0]?.id;

  return packagesWithValue
    .map((votePackage) => {
      if (votePackage.id === bestValueId) {
        return {
          ...votePackage,
          badge: "Best value",
          badgeTone: "bg-[#E6F3E5] text-[#365227]",
          merchandisingCopy: votePackage.bonusVotes
            ? `Lowest cost per vote in this stack, plus ${votePackage.bonusVotes} bonus votes.`
            : "Lowest cost per vote in this stack for supporters planning a bigger push.",
        };
      }

      if (votePackage.id === smallestPackageId) {
        return {
          ...votePackage,
          badge: "Quick start",
          badgeTone: "bg-[#EEF2FB] text-[#2F4E8A]",
          merchandisingCopy:
            "A lighter bundle for first-time supporters who want to move fast.",
        };
      }

      if (votePackage.bonusVotes > 0) {
        return {
          ...votePackage,
          badge: "Bonus boost",
          badgeTone: "bg-[#F8F0D8] text-[#7B6422]",
          merchandisingCopy: `Includes ${votePackage.bonusVotes} bonus votes to stretch every purchase further.`,
        };
      }

      return votePackage;
    })
    .sort((left, right) => {
      const score = (item: MerchandisedVotePackage) => {
        if (item.badge === "Best value") {
          return 0;
        }

        if (item.badge === "Quick start") {
          return 1;
        }

        if (item.badge === "Bonus boost") {
          return 2;
        }

        return 3;
      };

      return score(left) - score(right) || left.sortOrder - right.sortOrder;
    });
}

export function buildContestantCampaignPath(
  competitionId: string,
  contestantId: string,
  shareCode?: string | null,
) {
  const params = new URLSearchParams();

  if (shareCode) {
    params.set("share", shareCode);
  }

  const query = params.toString();

  return `/competitions/${competitionId}/contestants/${contestantId}${
    query ? `?${query}` : ""
  }`;
}

export function buildCompetitionResultsPath(
  competitionId: string,
  categoryId?: string | null,
) {
  const params = new URLSearchParams();

  if (categoryId) {
    params.set("category", categoryId);
  }

  const query = params.toString();

  return `/competitions/${competitionId}/results${query ? `?${query}` : ""}`;
}

export function getCompetitionMomentLabel(status: CompetitionStatus) {
  switch (status) {
    case "REGISTRATION_OPEN":
      return "Registration is live";
    case "REGISTRATION_CLOSED":
      return "Registration has closed";
    case "VOTING_OPEN":
      return "Voting is live";
    case "VOTING_PAUSED":
      return "Voting is paused";
    case "VOTING_CLOSED":
      return "Voting has closed";
    case "JUDGING_OPEN":
      return "Judging is live";
    case "JUDGING_CLOSED":
      return "Judging is locked";
    case "COMPLETED":
      return "Final results are available";
    case "ARCHIVED":
      return "Competition archived";
    case "CANCELLED":
      return "Competition cancelled";
    case "SCHEDULED":
      return "Competition scheduled";
    default:
      return "Competition in progress";
  }
}

export function getResultsVisibilityCopy(
  resultsVisibility: ResultsVisibility,
  showRankOnly: boolean,
  showExactVoteCount: boolean,
) {
  if (resultsVisibility === "HIDDEN") {
    return "Results are partially hidden until the organizer publishes them.";
  }

  if (resultsVisibility === "RANK_ONLY" || showRankOnly) {
    return "Public viewers can track ranking movement while detailed scoring stays protected.";
  }

  if (resultsVisibility === "SCORE_ONLY") {
    return "Scores are visible publicly, while rank movement is still managed carefully.";
  }

  if (!showExactVoteCount) {
    return "Full public results are enabled, but exact vote totals are intentionally softened.";
  }

  return "Full public results are visible, including exact vote movement where allowed.";
}

export function getStandingLabel(rank?: number | null) {
  if (rank === 1) {
    return "Current leader";
  }

  if (rank === 2) {
    return "Second place";
  }

  if (rank === 3) {
    return "Top three";
  }

  if (rank && rank > 0) {
    return `Rank #${rank}`;
  }

  return "Awaiting live ranking";
}
