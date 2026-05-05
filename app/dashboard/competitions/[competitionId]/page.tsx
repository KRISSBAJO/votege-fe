"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  competitionsApi,
  contestantsApi,
  integrationsApi,
  insightsApi,
  paymentsApi,
  votingApi,
} from "@/lib/api";
import type {
  CategorySummary,
  CompetitionAnnouncement,
  CompetitionFaq,
  VotePackage,
  VoteRule,
} from "@/lib/api/contracts";
import {
  getPreferredMediaProvider,
  uploadManagedFile,
} from "@/lib/media-upload";
import { useStatusToast } from "@/hooks/use-status-toast";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { IntegrationAccessPanel } from "@/components/competitions/integration-access-panel";
import { HelpHint } from "@/components/shared/help-hint";
import { ManagedImageField } from "@/components/shared/managed-image-field";
import { formatCurrency, formatDate } from "@/lib/utils";
import { slugify } from "@/lib/slug";

type CompetitionProfileDraft = {
  competitionId: string;
  title: string;
  shortDescription: string;
  bannerImageUrl: string;
  thumbnailUrl: string;
  visibility: string;
  status: string;
  resultsVisibility: string;
  allowLeaderboard: boolean;
  showExactVoteCount: boolean;
  showRankOnly: boolean;
  allowPublicProfiles: boolean;
  allowContestantSharing: boolean;
  enablePaidVoting: boolean;
  enableJudgeScoring: boolean;
};

type EditableCategoryDraft = {
  name: string;
  slug: string;
  description: string;
  coverImageUrl: string;
  votePrice: string;
  freeVoteLimit: number;
  maxContestants: string;
  sortOrder: number;
  isActive: boolean;
};

type EditablePackageDraft = {
  name: string;
  description: string;
  categoryId: string;
  votes: number;
  bonusVotes: number;
  price: string;
  currency: string;
  sortOrder: number;
  isActive: boolean;
};

type EditableVoteRuleDraft = {
  name: string;
  description: string;
  appliesToCategoryId: string;
  freeVotesPerUser: number;
  freeVotesPerContestant: number;
  freeVotesPerCategory: number;
  maxVotesPerUser: string;
  maxVotesPerDay: string;
  paidVotesAllowed: boolean;
  requiresVerification: boolean;
  isActive: boolean;
};

type EditableFaqDraft = {
  question: string;
  answer: string;
  sortOrder: number;
};

type EditableAnnouncementDraft = {
  title: string;
  body: string;
  isPublished: boolean;
  publishedAt: string;
};

type VotingSettingsDraft = {
  freeVotesPerCompetition: number;
  allowAnonymousFreeVotes: boolean;
  allowAnonymousPaidVotes: boolean;
  leaderboardRefreshSeconds: number;
};

function createCompetitionProfileDraft(competition: {
  id: string;
  title: string;
  shortDescription?: string | null;
  bannerImageUrl?: string | null;
  thumbnailUrl?: string | null;
  visibility: string;
  status: string;
  resultsVisibility: string;
  allowLeaderboard: boolean;
  showExactVoteCount: boolean;
  showRankOnly: boolean;
  allowPublicProfiles: boolean;
  allowContestantSharing: boolean;
  enablePaidVoting: boolean;
  enableJudgeScoring: boolean;
}): CompetitionProfileDraft {
  return {
    competitionId: competition.id,
    title: competition.title,
    shortDescription: competition.shortDescription ?? "",
    bannerImageUrl:
      competition.bannerImageUrl ?? competition.thumbnailUrl ?? "",
    thumbnailUrl:
      competition.thumbnailUrl ?? competition.bannerImageUrl ?? "",
    visibility: competition.visibility,
    status: competition.status,
    resultsVisibility: competition.resultsVisibility,
    allowLeaderboard: competition.allowLeaderboard,
    showExactVoteCount: competition.showExactVoteCount,
    showRankOnly: competition.showRankOnly,
    allowPublicProfiles: competition.allowPublicProfiles,
    allowContestantSharing: competition.allowContestantSharing,
    enablePaidVoting: competition.enablePaidVoting,
    enableJudgeScoring: competition.enableJudgeScoring,
  };
}

function createCategoryEditorDraft(category: CategorySummary): EditableCategoryDraft {
  return {
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    coverImageUrl: category.coverImageUrl ?? "",
    votePrice: category.votePrice ?? "",
    freeVoteLimit: category.freeVoteLimit,
    maxContestants: category.maxContestants?.toString() ?? "",
    sortOrder: category.sortOrder,
    isActive: category.isActive,
  };
}

function createPackageEditorDraft(votePackage: VotePackage): EditablePackageDraft {
  return {
    name: votePackage.name,
    description: votePackage.description ?? "",
    categoryId: votePackage.categoryId ?? "",
    votes: votePackage.votes,
    bonusVotes: votePackage.bonusVotes,
    price: votePackage.price,
    currency: votePackage.currency,
    sortOrder: votePackage.sortOrder,
    isActive: votePackage.isActive,
  };
}

function formatProviderLabel(provider: string | null | undefined) {
  if (!provider) {
    return "your configured media provider";
  }

  return provider
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function createVoteRuleEditorDraft(voteRule: VoteRule): EditableVoteRuleDraft {
  return {
    name: voteRule.name,
    description: voteRule.description ?? "",
    appliesToCategoryId: voteRule.appliesToCategoryId ?? "",
    freeVotesPerUser: voteRule.freeVotesPerUser,
    freeVotesPerContestant: voteRule.freeVotesPerContestant,
    freeVotesPerCategory: voteRule.freeVotesPerCategory,
    maxVotesPerUser: voteRule.maxVotesPerUser?.toString() ?? "",
    maxVotesPerDay: voteRule.maxVotesPerDay?.toString() ?? "",
    paidVotesAllowed: voteRule.paidVotesAllowed,
    requiresVerification: voteRule.requiresVerification,
    isActive: voteRule.isActive,
  };
}

function createFaqEditorDraft(faq: CompetitionFaq): EditableFaqDraft {
  return {
    question: faq.question,
    answer: faq.answer,
    sortOrder: faq.sortOrder,
  };
}

function createAnnouncementEditorDraft(
  announcement: CompetitionAnnouncement,
): EditableAnnouncementDraft {
  return {
    title: announcement.title,
    body: announcement.body,
    isPublished: announcement.isPublished,
    publishedAt: announcement.publishedAt
      ? announcement.publishedAt.slice(0, 16)
      : "",
  };
}

function getRegistrationMissingApprovalFields(registration: {
  categoryId?: string | null;
  fullName?: string | null;
  displayName?: string | null;
}) {
  const missing: string[] = [];

  if (!registration.categoryId) {
    missing.push("category");
  }

  if (!registration.fullName?.trim()) {
    missing.push("full name");
  }

  if (!registration.displayName?.trim()) {
    missing.push("display name");
  }

  return missing;
}

function getRegistrationReviewGuidance(registration: {
  status: string;
  categoryId?: string | null;
  fullName?: string | null;
  displayName?: string | null;
}) {
  const missingForApproval = getRegistrationMissingApprovalFields(registration);
  const canStartReview = ["SUBMITTED", "REJECTED"].includes(registration.status);
  const canApprove =
    !["APPROVED", "CANCELLED"].includes(registration.status) &&
    missingForApproval.length === 0;
  const canReject = !["APPROVED", "CANCELLED"].includes(registration.status);

  if (registration.status === "STARTED") {
    return {
      canStartReview,
      canApprove: false,
      canReject: false,
      nextStep: "Wait for submission",
      helper:
        "The entrant is still editing this draft. They need to submit it before moderation can begin.",
      missingForApproval,
    };
  }

  if (registration.status === "SUBMITTED") {
    return {
      canStartReview,
      canApprove,
      canReject,
      nextStep: canStartReview ? "Start review" : "Await update",
      helper:
        missingForApproval.length > 0
          ? `Submitted, but still missing ${missingForApproval.join(", ")} for approval.`
          : "Submitted and ready for moderation. Move it into review first, then make a final decision.",
      missingForApproval,
    };
  }

  if (registration.status === "UNDER_REVIEW") {
    return {
      canStartReview: false,
      canApprove,
      canReject,
      nextStep:
        missingForApproval.length > 0 ? "Reject or request fixes" : "Approve or reject",
      helper:
        missingForApproval.length > 0
          ? `Under review, but still missing ${missingForApproval.join(", ")} for approval.`
          : "Under review and ready for a final decision. Approve to create the contestant profile or reject to send it back.",
      missingForApproval,
    };
  }

  if (registration.status === "REJECTED") {
    return {
      canStartReview,
      canApprove,
      canReject,
      nextStep: canStartReview ? "Restart review" : "Await update",
      helper:
        missingForApproval.length > 0
          ? `Rejected entries can be reopened, but this one is still missing ${missingForApproval.join(", ")}.`
          : "Rejected entries can be reopened. Start review again when the entrant is ready for another pass.",
      missingForApproval,
    };
  }

  if (registration.status === "APPROVED") {
    return {
      canStartReview: false,
      canApprove: false,
      canReject: false,
      nextStep: "Approved",
      helper:
        "Already approved. This registration has been turned into a live contestant profile.",
      missingForApproval,
    };
  }

  return {
    canStartReview: false,
    canApprove: false,
    canReject: false,
    nextStep: "Closed",
    helper:
      "Cancelled registrations cannot move through moderation. Ask the entrant to start a new submission if needed.",
    missingForApproval,
  };
}

export default function CompetitionWorkbenchPage() {
  const params = useParams<{ competitionId: string }>();
  const competitionId = params.competitionId;
  const queryClient = useQueryClient();

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);
  const [competitionDraft, setCompetitionDraft] =
    useState<CompetitionProfileDraft | null>(null);
  const [isUploadingCompetitionBanner, setIsUploadingCompetitionBanner] =
    useState(false);

  const [categoryName, setCategoryName] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [categoryVotePrice, setCategoryVotePrice] = useState("");
  const [categoryFreeLimit, setCategoryFreeLimit] = useState(1);
  const [categorySortOrder, setCategorySortOrder] = useState(0);
  const [categoryDrafts, setCategoryDrafts] = useState<
    Record<string, EditableCategoryDraft>
  >({});

  const [contestantCategoryId, setContestantCategoryId] = useState("");
  const [contestantFullName, setContestantFullName] = useState("");
  const [contestantDisplayName, setContestantDisplayName] = useState("");
  const [contestantEmail, setContestantEmail] = useState("");
  const [contestantBio, setContestantBio] = useState("");

  const [packageName, setPackageName] = useState("");
  const [packageDescription, setPackageDescription] = useState("");
  const [packageCategoryId, setPackageCategoryId] = useState("");
  const [packageVotes, setPackageVotes] = useState(10);
  const [packageBonusVotes, setPackageBonusVotes] = useState(0);
  const [packagePrice, setPackagePrice] = useState("1000.00");
  const [packageCurrency, setPackageCurrency] = useState("NGN");
  const [packageSortOrder, setPackageSortOrder] = useState(0);
  const [packageDrafts, setPackageDrafts] = useState<
    Record<string, EditablePackageDraft>
  >({});

  const [settingsDraft, setSettingsDraft] = useState<VotingSettingsDraft | null>(null);
  const [leaderboardCategoryId, setLeaderboardCategoryId] = useState("");

  const [voteRuleName, setVoteRuleName] = useState("");
  const [voteRuleDescription, setVoteRuleDescription] = useState("");
  const [voteRuleCategoryId, setVoteRuleCategoryId] = useState("");
  const [voteRuleFreeVotesPerUser, setVoteRuleFreeVotesPerUser] = useState(1);
  const [voteRuleFreeVotesPerContestant, setVoteRuleFreeVotesPerContestant] =
    useState(1);
  const [voteRuleFreeVotesPerCategory, setVoteRuleFreeVotesPerCategory] =
    useState(1);
  const [voteRuleMaxVotesPerUser, setVoteRuleMaxVotesPerUser] = useState("");
  const [voteRuleMaxVotesPerDay, setVoteRuleMaxVotesPerDay] = useState("");
  const [voteRulePaidVotesAllowed, setVoteRulePaidVotesAllowed] = useState(true);
  const [voteRuleRequiresVerification, setVoteRuleRequiresVerification] =
    useState(true);
  const [voteRuleIsActive, setVoteRuleIsActive] = useState(true);
  const [voteRuleDrafts, setVoteRuleDrafts] = useState<
    Record<string, EditableVoteRuleDraft>
  >({});

  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [faqSortOrder, setFaqSortOrder] = useState(0);
  const [faqDrafts, setFaqDrafts] = useState<Record<string, EditableFaqDraft>>(
    {},
  );

  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementBody, setAnnouncementBody] = useState("");
  const [announcementPublished, setAnnouncementPublished] = useState(false);
  const [announcementPublishedAt, setAnnouncementPublishedAt] = useState("");
  const [announcementDrafts, setAnnouncementDrafts] = useState<
    Record<string, EditableAnnouncementDraft>
  >({});

  const competitionQuery = useQuery({
    queryKey: ["competitions", "detail", competitionId],
    queryFn: () => competitionsApi.get(competitionId),
  });
  const competition = competitionQuery.data;
  const activeCompetitionDraft = competition
    ? competitionDraft?.competitionId === competition.id
      ? competitionDraft
      : createCompetitionProfileDraft(competition)
    : null;

  const overviewQuery = useQuery({
    queryKey: ["insights", competitionId, "overview"],
    queryFn: () => insightsApi.overview(competitionId),
  });

  const contestantsQuery = useQuery({
    queryKey: ["contestants", competitionId, "manage"],
    queryFn: () => contestantsApi.listManageable(competitionId, { take: 20 }),
  });

  const registrationsQuery = useQuery({
    queryKey: ["registrations", competitionId, "manage"],
    queryFn: () =>
      contestantsApi.registrations.listManageable(competitionId, { take: 20 }),
  });

  const packagesQuery = useQuery({
    queryKey: ["packages", competitionId, "manage"],
    queryFn: () => paymentsApi.listManageablePackages(competitionId, { take: 20 }),
  });

  const settingsQuery = useQuery({
    queryKey: ["settings", competitionId],
    queryFn: () => votingApi.settings.get(competitionId),
  });

  const integrationSettingsQuery = useQuery({
    queryKey: ["integrations", competitionId, "settings"],
    queryFn: () => integrationsApi.settings.get(competitionId),
  });

  const integrationApiKeysQuery = useQuery({
    queryKey: ["integrations", competitionId, "api-keys"],
    queryFn: () => integrationsApi.apiKeys.list(competitionId),
  });

  const integrationWebhooksQuery = useQuery({
    queryKey: ["integrations", competitionId, "webhooks"],
    queryFn: () => integrationsApi.webhooks.list(competitionId),
  });

  const voteRulesQuery = useQuery({
    queryKey: ["voteRules", competitionId],
    queryFn: () => votingApi.rules.list(competitionId),
  });

  const faqsQuery = useQuery({
    queryKey: ["competitions", competitionId, "faqs"],
    queryFn: () => competitionsApi.faqs.list(competitionId),
  });

  const announcementsQuery = useQuery({
    queryKey: ["competitions", competitionId, "announcements"],
    queryFn: () => competitionsApi.announcements.list(competitionId),
  });

  const leaderboardQuery = useQuery({
    queryKey: ["leaderboard", competitionId, "studio", leaderboardCategoryId],
    queryFn: () =>
      votingApi.leaderboard(competitionId, {
        categoryId: leaderboardCategoryId || undefined,
      }),
  });

  const votesQuery = useQuery({
    queryKey: ["votes", competitionId, "manage"],
    queryFn: () => votingApi.listManageableVotes(competitionId, { take: 15 }),
  });

  const activeSettingsDraft = settingsDraft ?? {
    freeVotesPerCompetition: settingsQuery.data?.freeVotesPerCompetition ?? 1,
    allowAnonymousFreeVotes: settingsQuery.data?.allowAnonymousFreeVotes ?? false,
    allowAnonymousPaidVotes: settingsQuery.data?.allowAnonymousPaidVotes ?? false,
    leaderboardRefreshSeconds: settingsQuery.data?.leaderboardRefreshSeconds ?? 30,
  };

  const refreshCompetitionQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["competitions", "detail", competitionId],
      }),
      queryClient.invalidateQueries({ queryKey: ["competitions"] }),
      queryClient.invalidateQueries({ queryKey: ["contestants", competitionId] }),
      queryClient.invalidateQueries({
        queryKey: ["registrations", competitionId],
      }),
      queryClient.invalidateQueries({ queryKey: ["packages", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["settings", competitionId] }),
      queryClient.invalidateQueries({
        queryKey: ["integrations", competitionId, "settings"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["integrations", competitionId, "api-keys"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["integrations", competitionId, "webhooks"],
      }),
      queryClient.invalidateQueries({ queryKey: ["voteRules", competitionId] }),
      queryClient.invalidateQueries({
        queryKey: ["competitions", competitionId, "faqs"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["competitions", competitionId, "announcements"],
      }),
      queryClient.invalidateQueries({ queryKey: ["leaderboard", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["votes", competitionId] }),
      queryClient.invalidateQueries({ queryKey: ["insights", competitionId] }),
    ]);
  };

  const setCategoryDraftValue = (
    category: CategorySummary,
    updates: Partial<EditableCategoryDraft>,
  ) => {
    setCategoryDrafts((current) => ({
      ...current,
      [category.id]: {
        ...(current[category.id] ?? createCategoryEditorDraft(category)),
        ...updates,
      },
    }));
  };

  const setPackageDraftValue = (
    votePackage: VotePackage,
    updates: Partial<EditablePackageDraft>,
  ) => {
    setPackageDrafts((current) => ({
      ...current,
      [votePackage.id]: {
        ...(current[votePackage.id] ?? createPackageEditorDraft(votePackage)),
        ...updates,
      },
    }));
  };

  const setVoteRuleDraftValue = (
    voteRule: VoteRule,
    updates: Partial<EditableVoteRuleDraft>,
  ) => {
    setVoteRuleDrafts((current) => ({
      ...current,
      [voteRule.id]: {
        ...(current[voteRule.id] ?? createVoteRuleEditorDraft(voteRule)),
        ...updates,
      },
    }));
  };

  const setFaqDraftValue = (
    faq: CompetitionFaq,
    updates: Partial<EditableFaqDraft>,
  ) => {
    setFaqDrafts((current) => ({
      ...current,
      [faq.id]: {
        ...(current[faq.id] ?? createFaqEditorDraft(faq)),
        ...updates,
      },
    }));
  };

  const setAnnouncementDraftValue = (
    announcement: CompetitionAnnouncement,
    updates: Partial<EditableAnnouncementDraft>,
  ) => {
    setAnnouncementDrafts((current) => ({
      ...current,
      [announcement.id]: {
        ...(current[announcement.id] ??
          createAnnouncementEditorDraft(announcement)),
        ...updates,
      },
    }));
  };

  const createCategoryMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      competitionsApi.categories.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Category created.");
      setCategoryName("");
      setCategorySlug("");
      setCategoryDescription("");
      setCategoryVotePrice("");
      setCategorySortOrder(0);
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create category.",
      );
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: ({
      categoryId,
      payload,
    }: {
      categoryId: string;
      payload: Record<string, unknown>;
    }) => competitionsApi.categories.update(competitionId, categoryId, payload),
    onSuccess: async () => {
      setStatusMessage("Category updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update category.",
      );
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (categoryId: string) =>
      competitionsApi.categories.remove(competitionId, categoryId),
    onSuccess: async () => {
      setStatusMessage("Category deleted.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not delete category.",
      );
    },
  });

  const createContestantMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      contestantsApi.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Contestant created.");
      setContestantFullName("");
      setContestantDisplayName("");
      setContestantEmail("");
      setContestantBio("");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create contestant.",
      );
    },
  });

  const updateRegistrationMutation = useMutation({
    mutationFn: ({
      registrationId,
      action,
    }: {
      registrationId: string;
      action: "start-review" | "approve" | "reject";
    }) => {
      if (action === "start-review") {
        return contestantsApi.registrations.startReview(
          competitionId,
          registrationId,
          {},
        );
      }

      if (action === "approve") {
        return contestantsApi.registrations.approve(
          competitionId,
          registrationId,
          {},
        );
      }

      return contestantsApi.registrations.reject(competitionId, registrationId, {
        rejectionReason: "Rejected from frontend moderation workspace.",
      });
    },
    onSuccess: async (_, variables) => {
      if (variables.action === "start-review") {
        setStatusMessage(
          "Registration moved to Under review. You can now approve or reject it.",
        );
      } else if (variables.action === "approve") {
        setStatusMessage(
          "Registration approved. The contestant profile is now live in the competition workspace.",
        );
      } else {
        setStatusMessage(
          "Registration rejected. The entrant can update and resubmit later.",
        );
      }
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not update registration workflow.",
      );
    },
  });

  const createPackageMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      paymentsApi.createPackage(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Vote package created.");
      setPackageName("");
      setPackageDescription("");
      setPackageCategoryId("");
      setPackageVotes(10);
      setPackageBonusVotes(0);
      setPackagePrice("1000.00");
      setPackageSortOrder(0);
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create vote package.",
      );
    },
  });

  const updatePackageMutation = useMutation({
    mutationFn: ({
      votePackageId,
      payload,
    }: {
      votePackageId: string;
      payload: Record<string, unknown>;
    }) => paymentsApi.updatePackage(competitionId, votePackageId, payload),
    onSuccess: async () => {
      setStatusMessage("Vote package updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update vote package.",
      );
    },
  });

  const deletePackageMutation = useMutation({
    mutationFn: (votePackageId: string) =>
      paymentsApi.deletePackage(competitionId, votePackageId),
    onSuccess: async () => {
      setStatusMessage("Vote package removed.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not remove vote package.",
      );
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      votingApi.settings.update(competitionId, payload),
    onSuccess: async () => {
      setSettingsDraft(null);
      setStatusMessage("Voting settings updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update voting settings.",
      );
    },
  });

  const updateIntegrationSettingsMutation = useMutation({
    mutationFn: (payload: {
      issueRegistrationCodes?: boolean;
      registrationCodeMaxRedemptions?: number;
      registrationCodeExpiresInDays?: number | null;
    }) => integrationsApi.settings.update(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Registration code policy updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not update integration settings.",
      );
    },
  });

  const createIntegrationApiKeyMutation = useMutation({
    mutationFn: (payload: { name: string; expiresAt?: string }) =>
      integrationsApi.apiKeys.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Partner API key created.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not create the partner API key.",
      );
    },
  });

  const revokeIntegrationApiKeyMutation = useMutation({
    mutationFn: (apiKeyId: string) =>
      integrationsApi.apiKeys.revoke(competitionId, apiKeyId),
    onSuccess: async () => {
      setStatusMessage("Partner API key revoked.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not revoke the partner API key.",
      );
    },
  });

  const createIntegrationWebhookMutation = useMutation({
    mutationFn: (payload: {
      name: string;
      url: string;
      events: string[];
      isActive: boolean;
    }) => integrationsApi.webhooks.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Integration webhook created.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not create the integration webhook.",
      );
    },
  });

  const updateIntegrationWebhookMutation = useMutation({
    mutationFn: ({
      webhookId,
      payload,
    }: {
      webhookId: string;
      payload: {
        name?: string;
        url?: string;
        events?: string[];
        secret?: string;
        isActive?: boolean;
      };
    }) => integrationsApi.webhooks.update(competitionId, webhookId, payload),
    onSuccess: async () => {
      setStatusMessage("Integration webhook updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not update the integration webhook.",
      );
    },
  });

  const deleteIntegrationWebhookMutation = useMutation({
    mutationFn: (webhookId: string) =>
      integrationsApi.webhooks.remove(competitionId, webhookId),
    onSuccess: async () => {
      setStatusMessage("Integration webhook removed.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not remove the integration webhook.",
      );
    },
  });

  const createVoteRuleMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      votingApi.rules.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Vote rule created.");
      setVoteRuleName("");
      setVoteRuleDescription("");
      setVoteRuleCategoryId("");
      setVoteRuleFreeVotesPerUser(1);
      setVoteRuleFreeVotesPerContestant(1);
      setVoteRuleFreeVotesPerCategory(1);
      setVoteRuleMaxVotesPerUser("");
      setVoteRuleMaxVotesPerDay("");
      setVoteRulePaidVotesAllowed(true);
      setVoteRuleRequiresVerification(true);
      setVoteRuleIsActive(true);
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create vote rule.",
      );
    },
  });

  const updateVoteRuleMutation = useMutation({
    mutationFn: ({
      voteRuleId,
      payload,
    }: {
      voteRuleId: string;
      payload: Record<string, unknown>;
    }) => votingApi.rules.update(competitionId, voteRuleId, payload),
    onSuccess: async () => {
      setStatusMessage("Vote rule updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update vote rule.",
      );
    },
  });

  const deleteVoteRuleMutation = useMutation({
    mutationFn: (voteRuleId: string) =>
      votingApi.rules.remove(competitionId, voteRuleId),
    onSuccess: async () => {
      setStatusMessage("Vote rule deleted.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not delete vote rule.",
      );
    },
  });

  const createFaqMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      competitionsApi.faqs.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("FAQ item created.");
      setFaqQuestion("");
      setFaqAnswer("");
      setFaqSortOrder(0);
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not create FAQ item.",
      );
    },
  });

  const updateFaqMutation = useMutation({
    mutationFn: ({
      faqId,
      payload,
    }: {
      faqId: string;
      payload: Record<string, unknown>;
    }) => competitionsApi.faqs.update(competitionId, faqId, payload),
    onSuccess: async () => {
      setStatusMessage("FAQ updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update FAQ item.",
      );
    },
  });

  const deleteFaqMutation = useMutation({
    mutationFn: (faqId: string) => competitionsApi.faqs.remove(competitionId, faqId),
    onSuccess: async () => {
      setStatusMessage("FAQ removed.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not remove FAQ item.",
      );
    },
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      competitionsApi.announcements.create(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Announcement created.");
      setAnnouncementTitle("");
      setAnnouncementBody("");
      setAnnouncementPublished(false);
      setAnnouncementPublishedAt("");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not create competition announcement.",
      );
    },
  });

  const updateAnnouncementMutation = useMutation({
    mutationFn: ({
      announcementId,
      payload,
    }: {
      announcementId: string;
      payload: Record<string, unknown>;
    }) =>
      competitionsApi.announcements.update(competitionId, announcementId, payload),
    onSuccess: async () => {
      setStatusMessage("Announcement updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not update announcement.",
      );
    },
  });

  const deleteAnnouncementMutation = useMutation({
    mutationFn: (announcementId: string) =>
      competitionsApi.announcements.remove(competitionId, announcementId),
    onSuccess: async () => {
      setStatusMessage("Announcement removed.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not remove announcement.",
      );
    },
  });

  const recomputeLeaderboardMutation = useMutation({
    mutationFn: () => votingApi.recomputeLeaderboard(competitionId),
    onSuccess: async () => {
      setStatusMessage("Leaderboard recompute queued.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not queue leaderboard recompute.",
      );
    },
  });

  const updateVoteMutation = useMutation({
    mutationFn: ({
      voteId,
      action,
    }: {
      voteId: string;
      action: "validate" | "flag" | "reverse";
    }) => {
      if (action === "validate") {
        return votingApi.validateVote(voteId, {});
      }

      if (action === "flag") {
        return votingApi.flagVote(voteId, {
          reason: "Flagged from frontend moderation workspace.",
        });
      }

      return votingApi.reverseVote(voteId, {
        reason: "Reversed from frontend moderation workspace.",
      });
    },
    onSuccess: async () => {
      setStatusMessage("Vote moderation action completed.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not moderate the vote.",
      );
    },
  });
  const updateCompetitionMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      competitionsApi.update(competitionId, payload),
    onSuccess: async () => {
      setStatusMessage("Competition profile updated.");
      await refreshCompetitionQueries();
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not update the competition profile.",
      );
    },
  });

  const handleCompetitionBannerSelection = async (file: File) => {
    setIsUploadingCompetitionBanner(true);
    setStatusMessage(null);

    try {
      const asset = await uploadManagedFile(file, {
        provider: getPreferredMediaProvider(),
        type: "IMAGE",
        competitionId,
        purpose: "competition-banner",
      });

      const uploadedUrl =
        asset.secureUrl || asset.publicUrl || asset.thumbnailUrl || "";

      if (activeCompetitionDraft) {
        setCompetitionDraft({
          ...activeCompetitionDraft,
          bannerImageUrl: uploadedUrl,
          thumbnailUrl: asset.thumbnailUrl || uploadedUrl,
        });
      }
      setStatusMessage("Competition image uploaded. Save the profile to apply it.");
    } catch (error) {
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not upload the competition image.",
      );
    } finally {
      setIsUploadingCompetitionBanner(false);
    }
  };

  const preferredProviderLabel = formatProviderLabel(getPreferredMediaProvider());

  return (
    <div className="space-y-6" data-testid="competition-studio-page">
      {statusMessage ? (
        <div className="rounded-[24px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      {competition ? (
        <Panel className="rounded-[30px] bg-[linear-gradient(135deg,rgba(95,103,61,0.95),rgba(184,140,42,0.88))] text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/72">
                Competition studio
              </div>
              <h1 className="mt-3 text-4xl font-bold tracking-[-0.06em]">
                {competition.title}
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-white/80">
                This studio is wired to competitions, categories, contestant
                review, vote packages, settings, vote rules, analytics, and vote
                moderation endpoints.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/dashboard/analytics">
                <Button
                  variant="ghost"
                  className="border border-white/16 text-white hover:bg-white/10"
                >
                  Open analytics
                </Button>
              </Link>
              <Link href={`/dashboard/competitions/${competition.id}/control`}>
                <Button
                  variant="ghost"
                  className="border border-white/16 text-white hover:bg-white/10"
                >
                  Open control room
                </Button>
              </Link>
              <StatusBadge value={competition.status} className="bg-white/14 text-white" />
            </div>
          </div>
        </Panel>
      ) : null}

      {competition ? (
        <Panel className="rounded-[30px]">
          <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
                  Competition profile
                </div>
                <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Update the public face of this competition
                </h2>
              </div>

              <ManagedImageField
                title="Banner image"
                description="Replace the competition hero image used across the public directory and detail page."
                previewUrl={activeCompetitionDraft?.bannerImageUrl}
                shape="banner"
                providerLabel={preferredProviderLabel}
                actionLabel="Upload banner"
                replaceLabel="Replace banner"
                emptyDescription="Use the wide hero banner that should lead discovery cards, public pages, and the competition studio preview."
                helperNote="This banner drives the public competition hero and its thumbnail treatment once you save."
                onSelectFile={handleCompetitionBannerSelection}
                onRemove={() =>
                  activeCompetitionDraft
                    ? setCompetitionDraft({
                        ...activeCompetitionDraft,
                        bannerImageUrl: "",
                        thumbnailUrl: "",
                      })
                    : undefined
                }
                uploading={isUploadingCompetitionBanner}
              />
            </div>

            <div className="grid gap-4">
              <Input
                value={activeCompetitionDraft?.title ?? ""}
                onChange={(event) =>
                  activeCompetitionDraft
                    ? setCompetitionDraft({
                        ...activeCompetitionDraft,
                        title: event.target.value,
                      })
                    : undefined
                }
                placeholder="Competition title"
              />
              <Textarea
                value={activeCompetitionDraft?.shortDescription ?? ""}
                onChange={(event) =>
                  activeCompetitionDraft
                    ? setCompetitionDraft({
                        ...activeCompetitionDraft,
                        shortDescription: event.target.value,
                      })
                    : undefined
                }
                placeholder="Short public summary"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={activeCompetitionDraft?.visibility ?? "PUBLIC"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          visibility: event.target.value,
                        })
                      : undefined
                  }
                >
                  {["PUBLIC", "UNLISTED", "PRIVATE"].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
                <Select
                  value={activeCompetitionDraft?.status ?? "DRAFT"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          status: event.target.value,
                        })
                      : undefined
                  }
                >
                  {[
                    "DRAFT",
                    "SCHEDULED",
                    "REGISTRATION_OPEN",
                    "REGISTRATION_CLOSED",
                    "VOTING_OPEN",
                    "VOTING_PAUSED",
                    "VOTING_CLOSED",
                    "JUDGING_OPEN",
                    "JUDGING_CLOSED",
                    "COMPLETED",
                    "ARCHIVED",
                    "CANCELLED",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={activeCompetitionDraft?.resultsVisibility ?? "RANK_ONLY"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          resultsVisibility: event.target.value,
                        })
                      : undefined
                  }
                >
                  {["HIDDEN", "RANK_ONLY", "SCORE_ONLY", "FULL_PUBLIC"].map(
                    (value) => (
                      <option key={value} value={value}>
                        {value.replaceAll("_", " ")}
                      </option>
                    ),
                  )}
                </Select>
                <Select
                  value={activeCompetitionDraft?.allowLeaderboard ? "true" : "false"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          allowLeaderboard: event.target.value === "true",
                        })
                      : undefined
                  }
                >
                  <option value="true">Leaderboard enabled</option>
                  <option value="false">Leaderboard hidden</option>
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={activeCompetitionDraft?.showExactVoteCount ? "true" : "false"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          showExactVoteCount: event.target.value === "true",
                        })
                      : undefined
                  }
                >
                  <option value="true">Show exact vote totals</option>
                  <option value="false">Hide exact vote totals</option>
                </Select>
                <Select
                  value={activeCompetitionDraft?.showRankOnly ? "true" : "false"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          showRankOnly: event.target.value === "true",
                        })
                      : undefined
                  }
                >
                  <option value="false">Show scores and ranks</option>
                  <option value="true">Rank-only public view</option>
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={activeCompetitionDraft?.allowPublicProfiles ? "true" : "false"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          allowPublicProfiles: event.target.value === "true",
                        })
                      : undefined
                  }
                >
                  <option value="true">Contestant profiles public</option>
                  <option value="false">Contestant profiles restricted</option>
                </Select>
                <Select
                  value={activeCompetitionDraft?.allowContestantSharing ? "true" : "false"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          allowContestantSharing: event.target.value === "true",
                        })
                      : undefined
                  }
                >
                  <option value="true">Sharing enabled</option>
                  <option value="false">Sharing disabled</option>
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  value={activeCompetitionDraft?.enablePaidVoting ? "true" : "false"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          enablePaidVoting: event.target.value === "true",
                        })
                      : undefined
                  }
                >
                  <option value="true">Paid voting enabled</option>
                  <option value="false">Paid voting disabled</option>
                </Select>
                <Select
                  value={activeCompetitionDraft?.enableJudgeScoring ? "true" : "false"}
                  onChange={(event) =>
                    activeCompetitionDraft
                      ? setCompetitionDraft({
                          ...activeCompetitionDraft,
                          enableJudgeScoring: event.target.value === "true",
                        })
                      : undefined
                  }
                >
                  <option value="true">Judge scoring enabled</option>
                  <option value="false">Judge scoring disabled</option>
                </Select>
              </div>
              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm leading-7 text-slate-600">
                Admins and organizers can update the competition image here.
                Once saved, it shows up in the public competition cards too.
              </div>
              <Button
                className="w-full justify-center"
                onClick={() =>
                  activeCompetitionDraft
                    ? updateCompetitionMutation.mutate({
                        title: activeCompetitionDraft.title,
                        shortDescription:
                          activeCompetitionDraft.shortDescription || undefined,
                        bannerImageUrl:
                          activeCompetitionDraft.bannerImageUrl || undefined,
                        thumbnailUrl:
                          activeCompetitionDraft.thumbnailUrl ||
                          activeCompetitionDraft.bannerImageUrl ||
                          undefined,
                        visibility: activeCompetitionDraft.visibility,
                        status: activeCompetitionDraft.status,
                        resultsVisibility: activeCompetitionDraft.resultsVisibility,
                        allowLeaderboard: activeCompetitionDraft.allowLeaderboard,
                        showExactVoteCount:
                          activeCompetitionDraft.showExactVoteCount,
                        showRankOnly: activeCompetitionDraft.showRankOnly,
                        allowPublicProfiles:
                          activeCompetitionDraft.allowPublicProfiles,
                        allowContestantSharing:
                          activeCompetitionDraft.allowContestantSharing,
                        enablePaidVoting: activeCompetitionDraft.enablePaidVoting,
                        enableJudgeScoring:
                          activeCompetitionDraft.enableJudgeScoring,
                      })
                    : undefined
                }
                disabled={
                  updateCompetitionMutation.isPending ||
                  isUploadingCompetitionBanner ||
                  !activeCompetitionDraft?.title ||
                  !activeCompetitionDraft.bannerImageUrl
                }
              >
                {updateCompetitionMutation.isPending
                  ? "Saving..."
                  : "Save competition profile"}
              </Button>
            </div>
          </div>
        </Panel>
      ) : null}

      <IntegrationAccessPanel
        settings={integrationSettingsQuery.data}
        apiKeys={integrationApiKeysQuery.data?.items}
        webhooks={integrationWebhooksQuery.data?.items}
        isLoading={
          integrationSettingsQuery.isLoading ||
          integrationApiKeysQuery.isLoading ||
          integrationWebhooksQuery.isLoading
        }
        onSaveSettings={(payload) => {
          updateIntegrationSettingsMutation.mutate(payload);
        }}
        onCreateApiKey={(payload) => createIntegrationApiKeyMutation.mutateAsync(payload)}
        onRevokeApiKey={(apiKeyId) => {
          revokeIntegrationApiKeyMutation.mutate(apiKeyId);
        }}
        onCreateWebhook={(payload) =>
          createIntegrationWebhookMutation.mutateAsync(payload)
        }
        onUpdateWebhook={(webhookId, payload) =>
          updateIntegrationWebhookMutation.mutateAsync({ webhookId, payload })
        }
        onDeleteWebhook={(webhookId) => {
          deleteIntegrationWebhookMutation.mutate(webhookId);
        }}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Overview
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Competition analytics snapshot
          </h2>

          {overviewQuery.data ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                <div className="text-sm text-slate-500">Contestants</div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {overviewQuery.data.contestants.total}
                </div>
              </div>
              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                <div className="text-sm text-slate-500">Votes</div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {overviewQuery.data.votes.total}
                </div>
              </div>
              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                <div className="text-sm text-slate-500">Paid revenue</div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {formatCurrency(
                    overviewQuery.data.payments.netRevenue,
                    competition?.currency || "USD",
                  )}
                </div>
              </div>
              <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4">
                <div className="text-sm text-slate-500">Share clicks</div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {overviewQuery.data.sharing.clicks}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 text-sm text-slate-500">Loading analytics...</div>
          )}

          {competition ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={insightsApi.exportLeaderboardUrl(competition.id)}
                className="inline-flex rounded-full border border-black/8 bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:border-[#5F673D]/24"
              >
                Export leaderboard CSV
              </a>
              <a
                href={insightsApi.exportVotesUrl(competition.id)}
                className="inline-flex rounded-full border border-black/8 bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:border-[#5F673D]/24"
              >
                Export votes CSV
              </a>
            </div>
          ) : null}
        </Panel>

        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Categories
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Create and manage categories
          </h2>

          <div className="mt-6 grid gap-4">
            <Input
              value={categoryName}
              onChange={(event) => {
                const value = event.target.value;
                setCategoryName(value);
                setCategorySlug((current) => (current ? current : slugify(value)));
              }}
              placeholder="Best Smile"
            />
            <Textarea
              value={categoryDescription}
              onChange={(event) => setCategoryDescription(event.target.value)}
              placeholder="Optional category summary"
            />
            <Input
              value={categorySlug}
              onChange={(event) => setCategorySlug(slugify(event.target.value))}
              placeholder="best-smile"
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                value={categoryVotePrice}
                onChange={(event) => setCategoryVotePrice(event.target.value)}
                placeholder="100.00"
              />
              <Input
                type="number"
                value={categoryFreeLimit}
                onChange={(event) =>
                  setCategoryFreeLimit(Number(event.target.value) || 1)
                }
                placeholder="1"
              />
              <Input
                type="number"
                value={categorySortOrder}
                onChange={(event) =>
                  setCategorySortOrder(Number(event.target.value) || 0)
                }
                placeholder="0"
              />
            </div>
            <Button
              className="w-full justify-center"
              onClick={() =>
                createCategoryMutation.mutate({
                  name: categoryName,
                  slug: categorySlug,
                  description: categoryDescription || undefined,
                  votePrice: categoryVotePrice || undefined,
                  freeVoteLimit: categoryFreeLimit,
                  sortOrder: categorySortOrder,
                })
              }
              disabled={
                createCategoryMutation.isPending || !categoryName || !categorySlug
              }
            >
              {createCategoryMutation.isPending ? "Creating..." : "Create category"}
            </Button>
          </div>

          <div className="mt-6 space-y-3">
            {competition?.categories.length ? (
              competition.categories.map((category) => (
                (() => {
                  const draft =
                    categoryDrafts[category.id] ??
                    createCategoryEditorDraft(category);

                  return (
                    <div
                      key={category.id}
                      className="rounded-[22px] border border-black/6 px-4 py-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="font-medium text-slate-950">{category.name}</div>
                        <StatusBadge value={category.isActive ? "ACTIVE" : "INACTIVE"} />
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        {category.slug} · created {formatDate(category.createdAt)}
                      </div>

                      <div className="mt-4 grid gap-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Input
                            value={draft.name}
                            onChange={(event) =>
                              setCategoryDraftValue(category, {
                                name: event.target.value,
                              })
                            }
                            placeholder="Category name"
                          />
                          <Input
                            value={draft.slug}
                            onChange={(event) =>
                              setCategoryDraftValue(category, {
                                slug: slugify(event.target.value),
                              })
                            }
                            placeholder="category-slug"
                          />
                        </div>
                        <Textarea
                          value={draft.description}
                          onChange={(event) =>
                            setCategoryDraftValue(category, {
                              description: event.target.value,
                            })
                          }
                          placeholder="Description"
                        />
                        <div className="grid gap-3 sm:grid-cols-4">
                          <Input
                            value={draft.votePrice}
                            onChange={(event) =>
                              setCategoryDraftValue(category, {
                                votePrice: event.target.value,
                              })
                            }
                            placeholder="Vote price"
                          />
                          <Input
                            type="number"
                            value={draft.freeVoteLimit}
                            onChange={(event) =>
                              setCategoryDraftValue(category, {
                                freeVoteLimit: Number(event.target.value) || 0,
                              })
                            }
                            placeholder="Free limit"
                          />
                          <Input
                            type="number"
                            value={draft.sortOrder}
                            onChange={(event) =>
                              setCategoryDraftValue(category, {
                                sortOrder: Number(event.target.value) || 0,
                              })
                            }
                            placeholder="Sort order"
                          />
                          <Select
                            value={draft.isActive ? "true" : "false"}
                            onChange={(event) =>
                              setCategoryDraftValue(category, {
                                isActive: event.target.value === "true",
                              })
                            }
                          >
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                          </Select>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          onClick={() =>
                            updateCategoryMutation.mutate({
                              categoryId: category.id,
                              payload: {
                                name: draft.name,
                                slug: draft.slug,
                                description: draft.description || undefined,
                                votePrice: draft.votePrice || undefined,
                                freeVoteLimit: draft.freeVoteLimit,
                                maxContestants: draft.maxContestants
                                  ? Number(draft.maxContestants)
                                  : undefined,
                                sortOrder: draft.sortOrder,
                                isActive: draft.isActive,
                              },
                            })
                          }
                          disabled={!draft.name || !draft.slug}
                        >
                          Save category
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() =>
                            setCategoryDrafts((current) => {
                              const next = { ...current };
                              delete next[category.id];
                              return next;
                            })
                          }
                        >
                          Reset
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => deleteCategoryMutation.mutate(category.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })()
              ))
            ) : (
              <EmptyState
                title="No categories yet"
                description="Categories created here are immediately available on the public competition page."
              />
            )}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Contestants
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Direct contestant creation
          </h2>

          <div className="mt-6 grid gap-4">
            <Select
              value={contestantCategoryId}
              onChange={(event) => setContestantCategoryId(event.target.value)}
            >
              <option value="">Select category</option>
              {competition?.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Input
              value={contestantFullName}
              onChange={(event) => setContestantFullName(event.target.value)}
              placeholder="Jane Doe"
            />
            <Input
              value={contestantDisplayName}
              onChange={(event) => setContestantDisplayName(event.target.value)}
              placeholder="Jane"
            />
            <Input
              value={contestantEmail}
              onChange={(event) => setContestantEmail(event.target.value)}
              placeholder="jane@example.com"
            />
            <Textarea
              value={contestantBio}
              onChange={(event) => setContestantBio(event.target.value)}
              placeholder="Contestant bio"
            />
            <Button
              className="w-full justify-center"
              onClick={() =>
                createContestantMutation.mutate({
                  categoryId: contestantCategoryId,
                  fullName: contestantFullName,
                  displayName: contestantDisplayName,
                  email: contestantEmail || undefined,
                  bio: contestantBio || undefined,
                })
              }
              disabled={
                createContestantMutation.isPending ||
                !contestantCategoryId ||
                !contestantFullName ||
                !contestantDisplayName
              }
            >
              {createContestantMutation.isPending
                ? "Creating..."
                : "Create contestant"}
            </Button>
          </div>

          <div className="mt-6 space-y-3">
            {contestantsQuery.data?.items.length ? (
              contestantsQuery.data.items.map((contestant) => (
                <div
                  key={contestant.id}
                  className="rounded-[22px] border border-black/6 px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium text-slate-950">
                      {contestant.displayName}
                    </div>
                    <StatusBadge value={contestant.status} />
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {contestant.categoryName} · {contestant.totalVotesCached} votes
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No contestants yet"
                description="Approved and pending contestants will appear here."
              />
            )}
          </div>
        </Panel>

        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Registration review
            </div>
            <HelpHint
              label="Moderation flow"
              help="The clean workflow is: 1. Entrant submits. 2. You move it to Under review. 3. You approve to create the contestant profile, or reject to send it back. Approval requires category, full name, and display name."
            />
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Review self-service submissions
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-[20px] bg-[#F5F2E9] px-3 py-3">
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-900">
              Submitted
            </span>
            <span className="text-sm text-slate-400">→</span>
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-900">
              Under review
            </span>
            <span className="text-sm text-slate-400">→</span>
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-900">
              Approve or reject
            </span>
          </div>

          <div className="mt-6 space-y-3">
            {registrationsQuery.data?.items.length ? (
              registrationsQuery.data.items.map((registration) => {
                const guidance = getRegistrationReviewGuidance(registration);

                return (
                  <div
                    key={registration.id}
                    className="rounded-[22px] border border-black/6 px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-950">
                          {registration.displayName ||
                            registration.fullName ||
                            "Unnamed entrant"}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {registration.categoryName || "No category"} ·{" "}
                          {registration.email ||
                            registration.phone ||
                            "No contact"}
                        </div>
                      </div>
                      <StatusBadge value={registration.status} />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Next
                      </span>
                      <span className="rounded-full bg-[#F5F2E9] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-900">
                        {guidance.nextStep}
                      </span>
                      <HelpHint
                        label="Queue help"
                        help={guidance.helper}
                      />
                      {guidance.missingForApproval.length ? (
                        <span className="rounded-full bg-[#F8E6DF] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#893C31]">
                          Missing: {guidance.missingForApproval.join(", ")}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        className="disabled:cursor-not-allowed disabled:border-black/6 disabled:bg-[#F8F6EF] disabled:text-slate-400"
                        onClick={() =>
                          updateRegistrationMutation.mutate({
                            registrationId: registration.id,
                            action: "start-review",
                          })
                        }
                        disabled={
                          updateRegistrationMutation.isPending ||
                          !guidance.canStartReview
                        }
                        title={
                          guidance.canStartReview
                            ? "Move this entry into Under review."
                            : "Only submitted or rejected entries can move into Under review."
                        }
                      >
                        {registration.status === "REJECTED"
                          ? "Restart review"
                          : "Start review"}
                      </Button>
                      <Button
                        className="disabled:cursor-not-allowed disabled:bg-[#DDE7EA] disabled:text-slate-400 disabled:shadow-none"
                        onClick={() =>
                          updateRegistrationMutation.mutate({
                            registrationId: registration.id,
                            action: "approve",
                          })
                        }
                        disabled={
                          updateRegistrationMutation.isPending ||
                          !guidance.canApprove
                        }
                        title={
                          guidance.canApprove
                            ? "Approve this entry and create the contestant profile."
                            : guidance.missingForApproval.length
                              ? `Approval requires ${guidance.missingForApproval.join(", ")}.`
                              : "Approved or cancelled registrations cannot be approved again."
                        }
                      >
                        Approve entry
                      </Button>
                      <Button
                        variant="danger"
                        className="disabled:cursor-not-allowed disabled:bg-[#EBD5D0] disabled:text-white/70 disabled:shadow-none"
                        onClick={() =>
                          updateRegistrationMutation.mutate({
                            registrationId: registration.id,
                            action: "reject",
                          })
                        }
                        disabled={
                          updateRegistrationMutation.isPending ||
                          !guidance.canReject
                        }
                        title={
                          guidance.canReject
                            ? "Reject this entry and send it back for fixes."
                            : "Approved or cancelled registrations cannot be rejected here."
                        }
                      >
                        Reject entry
                      </Button>
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState
                title="No registrations to review"
                description="Public registrations will show up here for moderation."
              />
            )}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Vote packages
            </div>
            <HelpHint
              label="Packages help"
              help="Create paid vote bundles supporters can buy on the public competition page. Add a name, choose whether the package works across all categories or one specific category, then set votes, bonus votes, order, and price."
            />
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Create and manage paid offers
          </h2>

          <div className="mt-6 grid gap-4">
            <div className="space-y-2">
              <HelpHint
                label="Package name"
                help="This is the public title buyers will see. Use a short merchandising name like Support Pack, Starter Bundle, or VIP Boost."
              />
              <Input
                value={packageName}
                onChange={(event) => setPackageName(event.target.value)}
                placeholder="Support Pack"
              />
            </div>
            <div className="space-y-2">
              <HelpHint
                label="Description"
                help="Optional public copy that explains why this bundle is valuable, such as bonus votes, lowest cost per vote, or premium supporter access."
              />
              <Textarea
                value={packageDescription}
                onChange={(event) => setPackageDescription(event.target.value)}
                placeholder="Optional package description"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <HelpHint
                  label="Category scope"
                  help="Choose All categories if the package can be used anywhere in the event. Choose one category if the bundle should only support contestants in that category."
                />
                <Select
                  value={packageCategoryId}
                  onChange={(event) => setPackageCategoryId(event.target.value)}
                >
                  <option value="">All categories</option>
                  {competition?.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Base votes"
                  help="The number of paid votes the buyer gets before any promotional extras are added."
                />
                <Input
                  type="number"
                  value={packageVotes}
                  onChange={(event) => setPackageVotes(Number(event.target.value) || 1)}
                  placeholder="10"
                />
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Bonus votes"
                  help="Optional extra votes added on top of the base bundle to make the offer more attractive."
                />
                <Input
                  type="number"
                  value={packageBonusVotes}
                  onChange={(event) =>
                    setPackageBonusVotes(Number(event.target.value) || 0)
                  }
                  placeholder="0"
                />
              </div>
              <div className="space-y-2 sm:col-span-1">
                <HelpHint
                  label="Sort order"
                  help="Lower numbers appear earlier in the public package list. Use this to control which package is shown first."
                />
                <Input
                  type="number"
                  value={packageSortOrder}
                  onChange={(event) =>
                    setPackageSortOrder(Number(event.target.value) || 0)
                  }
                  placeholder="0"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <HelpHint
                  label="Price"
                  help="The amount a supporter pays for this package in the selected competition currency."
                />
                <Input
                  value={packagePrice}
                  onChange={(event) => setPackagePrice(event.target.value)}
                  placeholder="1000.00"
                />
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Currency"
                  help="Use the selling currency for this competition, such as NGN, USD, or GBP."
                />
                <Input
                  value={packageCurrency}
                  onChange={(event) => setPackageCurrency(event.target.value)}
                  placeholder="NGN"
                />
              </div>
            </div>
            <Button
              className="w-full justify-center"
              onClick={() =>
                createPackageMutation.mutate({
                  name: packageName,
                  description: packageDescription || undefined,
                  categoryId: packageCategoryId || undefined,
                  votes: packageVotes,
                  bonusVotes: packageBonusVotes,
                  price: packagePrice,
                  currency: packageCurrency,
                  sortOrder: packageSortOrder,
                })
              }
              disabled={createPackageMutation.isPending || !packageName || !packagePrice}
            >
              {createPackageMutation.isPending ? "Creating..." : "Create package"}
            </Button>
          </div>

          <div className="mt-6 space-y-3">
            {packagesQuery.data?.items.length ? (
              packagesQuery.data.items.map((votePackage) => (
                (() => {
                  const draft =
                    packageDrafts[votePackage.id] ??
                    createPackageEditorDraft(votePackage);

                  return (
                    <div
                      key={votePackage.id}
                      className="rounded-[22px] border border-black/6 px-4 py-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="font-medium text-slate-950">
                          {votePackage.name}
                        </div>
                        <StatusBadge
                          value={votePackage.isActive ? "ACTIVE" : "INACTIVE"}
                        />
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        {votePackage.votes + votePackage.bonusVotes} votes ·{" "}
                        {formatCurrency(votePackage.price, votePackage.currency)}
                      </div>

                      <div className="mt-4 grid gap-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Input
                            value={draft.name}
                            onChange={(event) =>
                              setPackageDraftValue(votePackage, {
                                name: event.target.value,
                              })
                            }
                            placeholder="Package name"
                          />
                          <Select
                            value={draft.categoryId}
                            onChange={(event) =>
                              setPackageDraftValue(votePackage, {
                                categoryId: event.target.value,
                              })
                            }
                          >
                            <option value="">All categories</option>
                            {competition?.categories.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <Textarea
                          value={draft.description}
                          onChange={(event) =>
                            setPackageDraftValue(votePackage, {
                              description: event.target.value,
                            })
                          }
                          placeholder="Description"
                        />
                        <div className="grid gap-3 sm:grid-cols-5">
                          <Input
                            type="number"
                            value={draft.votes}
                            onChange={(event) =>
                              setPackageDraftValue(votePackage, {
                                votes: Number(event.target.value) || 1,
                              })
                            }
                            placeholder="Votes"
                          />
                          <Input
                            type="number"
                            value={draft.bonusVotes}
                            onChange={(event) =>
                              setPackageDraftValue(votePackage, {
                                bonusVotes: Number(event.target.value) || 0,
                              })
                            }
                            placeholder="Bonus"
                          />
                          <Input
                            value={draft.price}
                            onChange={(event) =>
                              setPackageDraftValue(votePackage, {
                                price: event.target.value,
                              })
                            }
                            placeholder="Price"
                          />
                          <Input
                            value={draft.currency}
                            onChange={(event) =>
                              setPackageDraftValue(votePackage, {
                                currency: event.target.value,
                              })
                            }
                            placeholder="Currency"
                          />
                          <Input
                            type="number"
                            value={draft.sortOrder}
                            onChange={(event) =>
                              setPackageDraftValue(votePackage, {
                                sortOrder: Number(event.target.value) || 0,
                              })
                            }
                            placeholder="Sort"
                          />
                        </div>
                        <Select
                          value={draft.isActive ? "true" : "false"}
                          onChange={(event) =>
                            setPackageDraftValue(votePackage, {
                              isActive: event.target.value === "true",
                            })
                          }
                        >
                          <option value="true">Active</option>
                          <option value="false">Inactive</option>
                        </Select>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          onClick={() =>
                            updatePackageMutation.mutate({
                              votePackageId: votePackage.id,
                              payload: {
                                name: draft.name,
                                description: draft.description || undefined,
                                categoryId: draft.categoryId || undefined,
                                votes: draft.votes,
                                bonusVotes: draft.bonusVotes,
                                price: draft.price,
                                currency: draft.currency,
                                sortOrder: draft.sortOrder,
                                isActive: draft.isActive,
                              },
                            })
                          }
                          disabled={!draft.name || !draft.price}
                        >
                          Save package
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() =>
                            setPackageDrafts((current) => {
                              const next = { ...current };
                              delete next[votePackage.id];
                              return next;
                            })
                          }
                        >
                          Reset
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => deletePackageMutation.mutate(votePackage.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })()
              ))
            ) : (
              <EmptyState
                title="No vote packages yet"
                description="Public package sales will appear on the competition page as soon as you add one."
              />
            )}
          </div>
        </Panel>

        <Panel className="rounded-[30px]">
          <div className="flex items-center gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
              Voting controls
            </div>
            <HelpHint
              label="Voting help"
              help="This section controls free-vote limits, identity requirements, refresh timing, and reusable rules that shape how public voting works across the competition or inside a specific category."
            />
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Settings, rules, and leaderboard policy
          </h2>

          <div className="mt-6 grid gap-4">
            <div className="space-y-2">
              <HelpHint
                label="Free votes per competition"
                help="How many free votes one person gets across the whole competition before they must stop or switch to paid voting."
              />
              <Input
                type="number"
                value={activeSettingsDraft.freeVotesPerCompetition}
                onChange={(event) =>
                  setSettingsDraft((current) => ({
                    ...(current ?? activeSettingsDraft),
                    freeVotesPerCompetition: Number(event.target.value) || 0,
                  }))
                }
                placeholder="1"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <HelpHint
                  label="Free-vote identity"
                  help="Choose whether people must identify themselves before using free votes or whether anonymous free voting is allowed."
                />
                <Select
                  value={activeSettingsDraft.allowAnonymousFreeVotes ? "true" : "false"}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...(current ?? activeSettingsDraft),
                      allowAnonymousFreeVotes: event.target.value === "true",
                    }))
                  }
                >
                  <option value="false">Free votes require identity</option>
                  <option value="true">Allow anonymous free votes</option>
                </Select>
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Paid-vote identity"
                  help="Choose whether supporters must sign in before buying or spending paid votes, or whether anonymous paid checkout is allowed."
                />
                <Select
                  value={activeSettingsDraft.allowAnonymousPaidVotes ? "true" : "false"}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...(current ?? activeSettingsDraft),
                      allowAnonymousPaidVotes: event.target.value === "true",
                    }))
                  }
                >
                  <option value="false">Paid votes require account</option>
                  <option value="true">Allow anonymous paid votes</option>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <HelpHint
                label="Refresh interval"
                help="How often the public leaderboard should refresh. Lower values feel more live but create more update traffic."
              />
              <Input
                type="number"
                value={activeSettingsDraft.leaderboardRefreshSeconds}
                onChange={(event) =>
                  setSettingsDraft((current) => ({
                    ...(current ?? activeSettingsDraft),
                    leaderboardRefreshSeconds: Number(event.target.value) || 30,
                  }))
                }
                placeholder="30"
              />
            </div>
            <Button
              variant="secondary"
              className="w-full justify-center"
              onClick={() =>
                updateSettingsMutation.mutate({
                  freeVotesPerCompetition: activeSettingsDraft.freeVotesPerCompetition,
                  allowAnonymousFreeVotes:
                    activeSettingsDraft.allowAnonymousFreeVotes,
                  allowAnonymousPaidVotes:
                    activeSettingsDraft.allowAnonymousPaidVotes,
                  leaderboardRefreshSeconds:
                    activeSettingsDraft.leaderboardRefreshSeconds,
                })
              }
              disabled={updateSettingsMutation.isPending}
            >
              {updateSettingsMutation.isPending
                ? "Saving..."
                : "Update competition settings"}
            </Button>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm text-slate-600">
              Free votes per competition:{" "}
              <span className="font-semibold text-slate-900">
                {settingsQuery.data?.freeVotesPerCompetition ?? "--"}
              </span>
            </div>
            <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm text-slate-600">
              Refresh interval:{" "}
              <span className="font-semibold text-slate-900">
                {settingsQuery.data?.leaderboardRefreshSeconds ?? "--"}s
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-4">
            <div className="space-y-2">
              <HelpHint
                label="Rule name"
                help="Give the rule a clear operational name so admins know what it does, such as One free vote per contestant or Premium category paid-only."
              />
              <Input
                value={voteRuleName}
                onChange={(event) => setVoteRuleName(event.target.value)}
                placeholder="One free vote per contestant"
              />
            </div>
            <div className="space-y-2">
              <HelpHint
                label="Rule scope"
                help="Apply the rule to the full competition or narrow it to one category if that category needs special limits."
              />
              <Select
                value={voteRuleCategoryId}
                onChange={(event) => setVoteRuleCategoryId(event.target.value)}
              >
                <option value="">Applies to the full competition</option>
                {competition?.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <HelpHint
                label="Rule description"
                help="Optional internal explanation for your team. Use it to capture why the rule exists or when it should be used."
              />
              <Textarea
                value={voteRuleDescription}
                onChange={(event) => setVoteRuleDescription(event.target.value)}
                placeholder="Describe the rule..."
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <HelpHint
                  label="Per user"
                  help="How many free votes a single person can use under this rule."
                />
                <Input
                  type="number"
                  value={voteRuleFreeVotesPerUser}
                  onChange={(event) =>
                    setVoteRuleFreeVotesPerUser(Number(event.target.value) || 0)
                  }
                  placeholder="Free votes per user"
                />
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Per contestant"
                  help="How many free votes one person can give to the same contestant."
                />
                <Input
                  type="number"
                  value={voteRuleFreeVotesPerContestant}
                  onChange={(event) =>
                    setVoteRuleFreeVotesPerContestant(
                      Number(event.target.value) || 0,
                    )
                  }
                  placeholder="Free votes per contestant"
                />
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Per category"
                  help="How many free votes one person can use inside the category covered by this rule."
                />
                <Input
                  type="number"
                  value={voteRuleFreeVotesPerCategory}
                  onChange={(event) =>
                    setVoteRuleFreeVotesPerCategory(Number(event.target.value) || 0)
                  }
                  placeholder="Free votes per category"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <HelpHint
                  label="Max votes per user"
                  help="Optional hard cap for all vote activity by one person under this rule, including paid and free votes."
                />
                <Input
                  type="number"
                  value={voteRuleMaxVotesPerUser}
                  onChange={(event) => setVoteRuleMaxVotesPerUser(event.target.value)}
                  placeholder="Optional max votes per user"
                />
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Max votes per day"
                  help="Optional daily cap that resets each day. Useful when you want steady participation instead of vote spikes."
                />
                <Input
                  type="number"
                  value={voteRuleMaxVotesPerDay}
                  onChange={(event) => setVoteRuleMaxVotesPerDay(event.target.value)}
                  placeholder="Optional max votes per day"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <HelpHint
                  label="Paid votes"
                  help="Choose whether supporters can still use paid votes under this rule. Turn this off for free-only or judging-only scenarios."
                />
                <Select
                  value={voteRulePaidVotesAllowed ? "true" : "false"}
                  onChange={(event) =>
                    setVoteRulePaidVotesAllowed(event.target.value === "true")
                  }
                >
                  <option value="true">Paid votes allowed</option>
                  <option value="false">Paid votes blocked</option>
                </Select>
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Verification"
                  help="Choose whether people must pass a verification step before this rule allows their votes."
                />
                <Select
                  value={voteRuleRequiresVerification ? "true" : "false"}
                  onChange={(event) =>
                    setVoteRuleRequiresVerification(event.target.value === "true")
                  }
                >
                  <option value="true">Verification required</option>
                  <option value="false">Verification optional</option>
                </Select>
              </div>
              <div className="space-y-2">
                <HelpHint
                  label="Rule status"
                  help="Keep the rule active when it should immediately affect voting. Inactive rules stay saved but do not apply."
                />
                <Select
                  value={voteRuleIsActive ? "true" : "false"}
                  onChange={(event) => setVoteRuleIsActive(event.target.value === "true")}
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </Select>
              </div>
            </div>
            <Button
              className="w-full justify-center"
              onClick={() =>
                createVoteRuleMutation.mutate({
                  name: voteRuleName,
                  description: voteRuleDescription || undefined,
                  appliesToCategoryId: voteRuleCategoryId || undefined,
                  freeVotesPerUser: voteRuleFreeVotesPerUser,
                  freeVotesPerContestant: voteRuleFreeVotesPerContestant,
                  freeVotesPerCategory: voteRuleFreeVotesPerCategory,
                  maxVotesPerUser: voteRuleMaxVotesPerUser
                    ? Number(voteRuleMaxVotesPerUser)
                    : undefined,
                  maxVotesPerDay: voteRuleMaxVotesPerDay
                    ? Number(voteRuleMaxVotesPerDay)
                    : undefined,
                  paidVotesAllowed: voteRulePaidVotesAllowed,
                  requiresVerification: voteRuleRequiresVerification,
                  isActive: voteRuleIsActive,
                })
              }
              disabled={createVoteRuleMutation.isPending || !voteRuleName}
            >
              {createVoteRuleMutation.isPending ? "Creating..." : "Create vote rule"}
            </Button>
          </div>

          <div className="mt-6 space-y-3">
            {voteRulesQuery.data?.items.length ? (
              voteRulesQuery.data.items.map((voteRule) => (
                (() => {
                  const draft =
                    voteRuleDrafts[voteRule.id] ??
                    createVoteRuleEditorDraft(voteRule);

                  return (
                    <div
                      key={voteRule.id}
                      className="rounded-[22px] border border-black/6 px-4 py-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="font-medium text-slate-950">{voteRule.name}</div>
                        <StatusBadge
                          value={voteRule.isActive ? "ACTIVE" : "INACTIVE"}
                        />
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        {voteRule.appliesToCategoryId
                          ? "Category-specific rule"
                          : "Competition-wide rule"}{" "}
                        · updated {formatDate(voteRule.updatedAt)}
                      </div>

                      <div className="mt-4 grid gap-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Input
                            value={draft.name}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                name: event.target.value,
                              })
                            }
                            placeholder="Rule name"
                          />
                          <Select
                            value={draft.appliesToCategoryId}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                appliesToCategoryId: event.target.value,
                              })
                            }
                          >
                            <option value="">Full competition</option>
                            {competition?.categories.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <Textarea
                          value={draft.description}
                          onChange={(event) =>
                            setVoteRuleDraftValue(voteRule, {
                              description: event.target.value,
                            })
                          }
                          placeholder="Description"
                        />
                        <div className="grid gap-3 sm:grid-cols-3">
                          <Input
                            type="number"
                            value={draft.freeVotesPerUser}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                freeVotesPerUser: Number(event.target.value) || 0,
                              })
                            }
                            placeholder="Per user"
                          />
                          <Input
                            type="number"
                            value={draft.freeVotesPerContestant}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                freeVotesPerContestant:
                                  Number(event.target.value) || 0,
                              })
                            }
                            placeholder="Per contestant"
                          />
                          <Input
                            type="number"
                            value={draft.freeVotesPerCategory}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                freeVotesPerCategory:
                                  Number(event.target.value) || 0,
                              })
                            }
                            placeholder="Per category"
                          />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Input
                            type="number"
                            value={draft.maxVotesPerUser}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                maxVotesPerUser: event.target.value,
                              })
                            }
                            placeholder="Max votes per user"
                          />
                          <Input
                            type="number"
                            value={draft.maxVotesPerDay}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                maxVotesPerDay: event.target.value,
                              })
                            }
                            placeholder="Max votes per day"
                          />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <Select
                            value={draft.paidVotesAllowed ? "true" : "false"}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                paidVotesAllowed: event.target.value === "true",
                              })
                            }
                          >
                            <option value="true">Paid votes allowed</option>
                            <option value="false">Paid votes blocked</option>
                          </Select>
                          <Select
                            value={draft.requiresVerification ? "true" : "false"}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                requiresVerification:
                                  event.target.value === "true",
                              })
                            }
                          >
                            <option value="true">Verification required</option>
                            <option value="false">Verification optional</option>
                          </Select>
                          <Select
                            value={draft.isActive ? "true" : "false"}
                            onChange={(event) =>
                              setVoteRuleDraftValue(voteRule, {
                                isActive: event.target.value === "true",
                              })
                            }
                          >
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                          </Select>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          onClick={() =>
                            updateVoteRuleMutation.mutate({
                              voteRuleId: voteRule.id,
                              payload: {
                                name: draft.name,
                                description: draft.description || undefined,
                                appliesToCategoryId:
                                  draft.appliesToCategoryId || undefined,
                                freeVotesPerUser: draft.freeVotesPerUser,
                                freeVotesPerContestant:
                                  draft.freeVotesPerContestant,
                                freeVotesPerCategory: draft.freeVotesPerCategory,
                                maxVotesPerUser: draft.maxVotesPerUser
                                  ? Number(draft.maxVotesPerUser)
                                  : undefined,
                                maxVotesPerDay: draft.maxVotesPerDay
                                  ? Number(draft.maxVotesPerDay)
                                  : undefined,
                                paidVotesAllowed: draft.paidVotesAllowed,
                                requiresVerification: draft.requiresVerification,
                                isActive: draft.isActive,
                              },
                            })
                          }
                          disabled={!draft.name}
                        >
                          Save rule
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() =>
                            setVoteRuleDrafts((current) => {
                              const next = { ...current };
                              delete next[voteRule.id];
                              return next;
                            })
                          }
                        >
                          Reset
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => deleteVoteRuleMutation.mutate(voteRule.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })()
              ))
            ) : (
              <EmptyState
                title="No vote rules yet"
                description="Rules created here are enforced by the voting backend."
              />
            )}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Leaderboard control
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Manage public leaderboard behavior
          </h2>

          <div className="mt-6 grid gap-4">
            <Select
              value={leaderboardCategoryId}
              onChange={(event) => setLeaderboardCategoryId(event.target.value)}
            >
              <option value="">All categories</option>
              {competition?.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                variant="secondary"
                onClick={() => recomputeLeaderboardMutation.mutate()}
                disabled={recomputeLeaderboardMutation.isPending}
              >
                {recomputeLeaderboardMutation.isPending
                  ? "Queueing..."
                  : "Recompute leaderboard"}
              </Button>
              <Link href={`/competitions/${competitionId}`}>
                <Button variant="ghost" className="w-full justify-center">
                  Open public voting page
                </Button>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Button
                variant="ghost"
                onClick={() =>
                  updateCompetitionMutation.mutate({
                    allowLeaderboard: !competition?.allowLeaderboard,
                  })
                }
              >
                {competition?.allowLeaderboard
                  ? "Hide leaderboard"
                  : "Enable leaderboard"}
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  updateCompetitionMutation.mutate({
                    showRankOnly: !competition?.showRankOnly,
                  })
                }
              >
                {competition?.showRankOnly
                  ? "Show scores again"
                  : "Switch to rank only"}
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  updateCompetitionMutation.mutate({
                    showExactVoteCount: !competition?.showExactVoteCount,
                  })
                }
              >
                {competition?.showExactVoteCount
                  ? "Hide exact totals"
                  : "Show exact totals"}
              </Button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm text-slate-600">
              Results visibility:{" "}
              <span className="font-semibold text-slate-900">
                {competition?.resultsVisibility.replaceAll("_", " ") ?? "--"}
              </span>
            </div>
            <div className="rounded-[24px] bg-[#F4F2E8] px-4 py-4 text-sm text-slate-600">
              Current mode:{" "}
              <span className="font-semibold text-slate-900">
                {competition?.showRankOnly ? "Rank only" : "Full leaderboard"}
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {leaderboardQuery.data?.categories.some(
              (category) => category.entries.length > 0,
            ) ? (
              leaderboardQuery.data.categories.map((category) => (
                <div
                  key={category.categoryId}
                  className="rounded-[22px] border border-black/6 px-4 py-4"
                >
                  <div className="font-medium text-slate-950">
                    {category.categoryName}
                  </div>
                  <div className="mt-3 space-y-2">
                    {category.entries.slice(0, 3).map((entry, index) => (
                      <div
                        key={entry.contestantId}
                        className="flex items-center justify-between gap-3 rounded-[18px] bg-[#F8F6EF] px-3 py-2 text-sm"
                      >
                        <div className="font-medium text-slate-900">
                          #{entry.rank ?? index + 1} {entry.contestantName}
                        </div>
                        <div className="text-slate-500">
                          {competition?.showRankOnly
                            ? "Rank visible"
                            : `${entry.totalVotes} votes`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No leaderboard data yet"
                description="As votes and judge scores come in, the preview will appear here."
              />
            )}
          </div>
        </Panel>

        <Panel className="rounded-[30px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            FAQ management
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
            Answer recurring contestant and voter questions
          </h2>

          <div className="mt-6 grid gap-4">
            <Input
              value={faqQuestion}
              onChange={(event) => setFaqQuestion(event.target.value)}
              placeholder="How do I buy votes?"
            />
            <Textarea
              value={faqAnswer}
              onChange={(event) => setFaqAnswer(event.target.value)}
              placeholder="Explain the process clearly for contestants and voters."
            />
            <Input
              type="number"
              value={faqSortOrder}
              onChange={(event) => setFaqSortOrder(Number(event.target.value) || 0)}
              placeholder="0"
            />
            <Button
              className="w-full justify-center"
              onClick={() =>
                createFaqMutation.mutate({
                  question: faqQuestion,
                  answer: faqAnswer,
                  sortOrder: faqSortOrder,
                })
              }
              disabled={createFaqMutation.isPending || !faqQuestion || !faqAnswer}
            >
              {createFaqMutation.isPending ? "Creating..." : "Create FAQ item"}
            </Button>
          </div>

          <div className="mt-6 space-y-3">
            {faqsQuery.data?.items.length ? (
              faqsQuery.data.items.map((faq) => {
                const draft = faqDrafts[faq.id] ?? createFaqEditorDraft(faq);

                return (
                  <div
                    key={faq.id}
                    className="rounded-[22px] border border-black/6 px-4 py-4"
                  >
                    <div className="grid gap-3">
                      <Input
                        value={draft.question}
                        onChange={(event) =>
                          setFaqDraftValue(faq, {
                            question: event.target.value,
                          })
                        }
                        placeholder="Question"
                      />
                      <Textarea
                        value={draft.answer}
                        onChange={(event) =>
                          setFaqDraftValue(faq, {
                            answer: event.target.value,
                          })
                        }
                        placeholder="Answer"
                      />
                      <Input
                        type="number"
                        value={draft.sortOrder}
                        onChange={(event) =>
                          setFaqDraftValue(faq, {
                            sortOrder: Number(event.target.value) || 0,
                          })
                        }
                        placeholder="Sort order"
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          updateFaqMutation.mutate({
                            faqId: faq.id,
                            payload: {
                              question: draft.question,
                              answer: draft.answer,
                              sortOrder: draft.sortOrder,
                            },
                          })
                        }
                        disabled={!draft.question || !draft.answer}
                      >
                        Save FAQ
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setFaqDrafts((current) => {
                            const next = { ...current };
                            delete next[faq.id];
                            return next;
                          })
                        }
                      >
                        Reset
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => deleteFaqMutation.mutate(faq.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState
                title="No FAQ items yet"
                description="Publishing a few strong answers here will reduce support load on the public page."
              />
            )}
          </div>
        </Panel>
      </div>

      <Panel className="rounded-[30px]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
          Announcement management
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
          Publish updates for voters, judges, and contestants
        </h2>

        <div className="mt-6 grid gap-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px_220px]">
            <Input
              value={announcementTitle}
              onChange={(event) => setAnnouncementTitle(event.target.value)}
              placeholder="Voting opens this evening"
            />
            <Input
              type="datetime-local"
              value={announcementPublishedAt}
              onChange={(event) => setAnnouncementPublishedAt(event.target.value)}
            />
            <Select
              value={announcementPublished ? "true" : "false"}
              onChange={(event) =>
                setAnnouncementPublished(event.target.value === "true")
              }
            >
              <option value="false">Save as draft</option>
              <option value="true">Publish now</option>
            </Select>
          </div>
          <Textarea
            value={announcementBody}
            onChange={(event) => setAnnouncementBody(event.target.value)}
            placeholder="Share what changed, what opens next, and what participants should do."
          />
          <Button
            className="w-full justify-center"
            onClick={() =>
              createAnnouncementMutation.mutate({
                title: announcementTitle,
                body: announcementBody,
                isPublished: announcementPublished,
                publishedAt: announcementPublishedAt || undefined,
              })
            }
            disabled={
              createAnnouncementMutation.isPending ||
              !announcementTitle ||
              !announcementBody
            }
          >
            {createAnnouncementMutation.isPending
              ? "Creating..."
              : "Create announcement"}
          </Button>
        </div>

        <div className="mt-6 space-y-3">
          {announcementsQuery.data?.items.length ? (
            announcementsQuery.data.items.map((announcement) => {
              const draft =
                announcementDrafts[announcement.id] ??
                createAnnouncementEditorDraft(announcement);

              return (
                <div
                  key={announcement.id}
                  className="rounded-[22px] border border-black/6 px-4 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="font-medium text-slate-950">
                      {announcement.title}
                    </div>
                    <StatusBadge
                      value={announcement.isPublished ? "PUBLISHED" : "DRAFT"}
                    />
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {announcement.publishedAt
                      ? `Published ${formatDate(announcement.publishedAt)}`
                      : "Not yet published"}
                  </div>

                  <div className="mt-4 grid gap-3">
                    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px_220px]">
                      <Input
                        value={draft.title}
                        onChange={(event) =>
                          setAnnouncementDraftValue(announcement, {
                            title: event.target.value,
                          })
                        }
                        placeholder="Announcement title"
                      />
                      <Input
                        type="datetime-local"
                        value={draft.publishedAt}
                        onChange={(event) =>
                          setAnnouncementDraftValue(announcement, {
                            publishedAt: event.target.value,
                          })
                        }
                      />
                      <Select
                        value={draft.isPublished ? "true" : "false"}
                        onChange={(event) =>
                          setAnnouncementDraftValue(announcement, {
                            isPublished: event.target.value === "true",
                          })
                        }
                      >
                        <option value="false">Draft</option>
                        <option value="true">Published</option>
                      </Select>
                    </div>
                    <Textarea
                      value={draft.body}
                      onChange={(event) =>
                        setAnnouncementDraftValue(announcement, {
                          body: event.target.value,
                        })
                      }
                      placeholder="Announcement copy"
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() =>
                        updateAnnouncementMutation.mutate({
                          announcementId: announcement.id,
                          payload: {
                            title: draft.title,
                            body: draft.body,
                            isPublished: draft.isPublished,
                            publishedAt: draft.publishedAt || undefined,
                          },
                        })
                      }
                      disabled={!draft.title || !draft.body}
                    >
                      Save announcement
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        setAnnouncementDrafts((current) => {
                          const next = { ...current };
                          delete next[announcement.id];
                          return next;
                        })
                      }
                    >
                      Reset
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => deleteAnnouncementMutation.mutate(announcement.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })
          ) : (
            <EmptyState
              title="No announcements yet"
              description="Announcements will appear on the public competition page once you publish them."
            />
          )}
        </div>
      </Panel>

      <Panel className="rounded-[30px]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
          Vote moderation
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
          Review recent vote activity
        </h2>

        <div className="mt-6 space-y-3">
          {votesQuery.data?.items.length ? (
            votesQuery.data.items.map((vote) => (
              <div
                key={vote.id}
                className="grid gap-4 rounded-[24px] border border-black/6 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="font-medium text-slate-950">
                      {vote.contestantName}
                    </div>
                    <StatusBadge value={vote.status} />
                  </div>
                  <div className="mt-2 text-sm text-slate-500">
                    {vote.type} · qty {vote.quantity} · {vote.verificationMethod}
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {vote.voterEmail ||
                      vote.voterPhone ||
                      vote.ipAddress ||
                      "No voter identity"}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      updateVoteMutation.mutate({
                        voteId: vote.id,
                        action: "validate",
                      })
                    }
                  >
                    Validate
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      updateVoteMutation.mutate({
                        voteId: vote.id,
                        action: "flag",
                      })
                    }
                  >
                    Flag
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() =>
                      updateVoteMutation.mutate({
                        voteId: vote.id,
                        action: "reverse",
                      })
                    }
                  >
                    Reverse
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              title="No votes available for moderation"
              description="As votes arrive, they will show up here for review and action."
            />
          )}
        </div>
      </Panel>
    </div>
  );
}
