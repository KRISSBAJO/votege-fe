import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  buildApiUrl,
} from "./client";
import type {
  AdminUser,
  AdminUserListResponse,
  AuditEntityType,
  AuditLogListResponse,
  AuthSession,
  AuthSessionList,
  AuthUser,
  CheckoutSession,
  CompetitionAnnouncement,
  CompetitionAnnouncementListResponse,
  CompetitionDetail,
  CompetitionIntegrationApiKey,
  CompetitionIntegrationApiKeyCreated,
  CompetitionIntegrationApiKeyListResponse,
  CompetitionIntegrationSettings,
  CompetitionIntegrationWebhook,
  CompetitionIntegrationWebhookCreated,
  CompetitionIntegrationWebhookListResponse,
  CompetitionFaq,
  CompetitionFaqListResponse,
  CompetitionFunnel,
  CompetitionLeaderboard,
  CompetitionLifecycleRunResult,
  CompetitionListResponse,
  CompetitionOverview,
  CompetitionSetting,
  CompetitionTopContestantList,
  CompetitionTimeseries,
  ContestantDetail,
  ContestantListResponse,
  ContestantRegistrationCode,
  ContestantRegistrationDetail,
  ContestantRegistrationListResponse,
  EmailVerificationResult,
  FraudAnalysisQueued,
  FraudFlag,
  FraudFlagListResponse,
  JudgeAssignment,
  JudgeAssignmentListResponse,
  JudgeAssignmentWorkbench,
  JudgeScoreCard,
  JudgeScoreCardListResponse,
  ManagedVote,
  ManagedVoteListResponse,
  MediaAsset,
  MediaAssetAccessLink,
  MediaAssetDeletionResult,
  MediaAssetListResponse,
  MediaUploadTarget,
  ModerationAction,
  ModerationActionListResponse,
  Notification,
  NotificationBroadcastResult,
  NotificationDeliveryQueued,
  NotificationListResponse,
  NotificationPreferenceListResponse,
  OrganizationDetail,
  OrganizationListResponse,
  OrganizationMember,
  OrganizationMemberListResponse,
  OtpDispatchResponse,
  PasswordResetResult,
  PaymentRecoveryResult,
  PaymentReconciliationResult,
  PaymentTransaction,
  PaymentTransactionListResponse,
  PermissionSnapshot,
  PlatformThemeSetting,
  ScoringCriterion,
  ScoringCriterionListResponse,
  SessionRevokeResult,
  SupportTicket,
  SupportTicketListResponse,
  VotePackage,
  VotePackageListResponse,
  VoteReceipt,
  VoteRule,
  VoteRuleListResponse,
  VoteWalletListResponse,
  VoteWalletTransactionListResponse,
} from "./contracts";

export const authApi = {
  register(payload: {
    firstName: string;
    lastName?: string;
    email: string;
    username?: string;
    password: string;
  }) {
    return apiPost<AuthSession>("/auth/register", payload);
  },

  login(payload: { identifier: string; password: string }) {
    return apiPost<AuthSession>("/auth/login", payload);
  },

  requestLoginOtp(payload: { identifier: string }) {
    return apiPost<OtpDispatchResponse>("/auth/login/request-otp", payload);
  },

  verifyLoginOtp(payload: { identifier: string; code: string }) {
    return apiPost<AuthSession>("/auth/login/verify-otp", payload);
  },

  logout() {
    return apiPost<SessionRevokeResult>("/auth/logout");
  },

  me() {
    return apiGet<AuthUser>("/auth/me");
  },

  permissions() {
    return apiGet<PermissionSnapshot>("/auth/permissions");
  },

  requestEmailVerificationOtp() {
    return apiPost<OtpDispatchResponse>("/auth/email/request-verification-otp");
  },

  verifyEmailOtp(payload: { code: string }) {
    return apiPost<EmailVerificationResult>("/auth/email/verify-otp", payload);
  },

  requestPasswordResetOtp(payload: { email: string }) {
    return apiPost<OtpDispatchResponse>("/auth/password/request-reset-otp", payload);
  },

  resetPassword(payload: { email: string; code: string; newPassword: string }) {
    return apiPost<PasswordResetResult>("/auth/password/reset", payload);
  },

  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return apiPost<PasswordResetResult>("/auth/password/change", payload);
  },

  sessions() {
    return apiGet<AuthSessionList>("/auth/sessions");
  },

  revokeOtherSessions() {
    return apiPost<SessionRevokeResult>("/auth/sessions/revoke-others");
  },

  revokeSession(sessionId: string) {
    return apiPost<SessionRevokeResult>(`/auth/sessions/${sessionId}/revoke`);
  },
};

export const organizationsApi = {
  list(params?: {
    search?: string;
    isActive?: boolean;
    ownedOnly?: boolean;
    skip?: number;
    take?: number;
  }) {
    return apiGet<OrganizationListResponse>("/organizations", { params });
  },

  get(id: string) {
    return apiGet<OrganizationDetail>(`/organizations/${id}`);
  },

  create(payload: {
    name: string;
    slug: string;
    description?: string;
    logoUrl?: string;
    websiteUrl?: string;
    supportEmail?: string;
    supportPhone?: string;
    ownerUserId?: string;
  }) {
    return apiPost<OrganizationDetail>("/organizations", payload);
  },

  update(id: string, payload: Record<string, unknown>) {
    return apiPatch<OrganizationDetail>(`/organizations/${id}`, payload);
  },

  listMembers(id: string) {
    return apiGet<OrganizationMemberListResponse>(`/organizations/${id}/members`);
  },

  addMember(
    id: string,
    payload: { userId: string; role: string; title?: string },
  ) {
    return apiPost<OrganizationMember>(`/organizations/${id}/members`, payload);
  },

  updateMember(id: string, memberId: string, payload: Record<string, unknown>) {
    return apiPatch<OrganizationMember>(
      `/organizations/${id}/members/${memberId}`,
      payload,
    );
  },
};

export const competitionsApi = {
  list(params?: {
    search?: string;
    status?: string;
    visibility?: string;
    organizationId?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<CompetitionListResponse>("/competitions", { params });
  },

  listManageable(params?: {
    search?: string;
    status?: string;
    organizationId?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<CompetitionListResponse>("/competitions/manage", { params });
  },

  get(id: string) {
    return apiGet<CompetitionDetail>(`/competitions/${id}`);
  },

  create(payload: Record<string, unknown>) {
    return apiPost<CompetitionDetail>("/competitions", payload);
  },

  update(id: string, payload: Record<string, unknown>) {
    return apiPatch<CompetitionDetail>(`/competitions/${id}`, payload);
  },

  faqs: {
    list(competitionId: string) {
      return apiGet<CompetitionFaqListResponse>(
        `/competitions/${competitionId}/faqs`,
      );
    },

    create(competitionId: string, payload: Record<string, unknown>) {
      return apiPost<CompetitionFaq>(
        `/competitions/${competitionId}/faqs`,
        payload,
      );
    },

    update(competitionId: string, faqId: string, payload: Record<string, unknown>) {
      return apiPatch<CompetitionFaq>(
        `/competitions/${competitionId}/faqs/${faqId}`,
        payload,
      );
    },

    remove(competitionId: string, faqId: string) {
      return apiDelete<{ deleted: boolean; id: string }>(
        `/competitions/${competitionId}/faqs/${faqId}`,
      );
    },
  },

  announcements: {
    list(competitionId: string) {
      return apiGet<CompetitionAnnouncementListResponse>(
        `/competitions/${competitionId}/announcements`,
      );
    },

    create(competitionId: string, payload: Record<string, unknown>) {
      return apiPost<CompetitionAnnouncement>(
        `/competitions/${competitionId}/announcements`,
        payload,
      );
    },

    update(
      competitionId: string,
      announcementId: string,
      payload: Record<string, unknown>,
    ) {
      return apiPatch<CompetitionAnnouncement>(
        `/competitions/${competitionId}/announcements/${announcementId}`,
        payload,
      );
    },

    remove(competitionId: string, announcementId: string) {
      return apiDelete<{ deleted: boolean; id: string }>(
        `/competitions/${competitionId}/announcements/${announcementId}`,
      );
    },
  },

  categories: {
    list(competitionId: string) {
      return apiGet<{ items: CompetitionDetail["categories"]; count: number; skip: number; take: number }>(
        `/competitions/${competitionId}/categories`,
      );
    },

    create(competitionId: string, payload: Record<string, unknown>) {
      return apiPost(`/competitions/${competitionId}/categories`, payload);
    },

    update(
      competitionId: string,
      categoryId: string,
      payload: Record<string, unknown>,
    ) {
      return apiPatch(
        `/competitions/${competitionId}/categories/${categoryId}`,
        payload,
      );
    },

    remove(competitionId: string, categoryId: string) {
      return apiDelete(`/competitions/${competitionId}/categories/${categoryId}`);
    },
  },
};

export const contestantsApi = {
  me: {
    registrations(
      params?: {
        status?: string;
        categoryId?: string;
        search?: string;
        skip?: number;
        take?: number;
      },
    ) {
      return apiGet<ContestantRegistrationListResponse>("/contestants/me/registrations", {
        params,
      });
    },

    profiles(
      params?: {
        status?: string;
        categoryId?: string;
        search?: string;
        skip?: number;
        take?: number;
      },
    ) {
      return apiGet<ContestantListResponse>("/contestants/me/profiles", {
        params,
      });
    },
  },

  listPublic(
    competitionId: string,
    params?: {
      status?: string;
      categoryId?: string;
      search?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<ContestantListResponse>(
      `/competitions/${competitionId}/contestants`,
      { params },
    );
  },

  listManageable(
    competitionId: string,
    params?: {
      status?: string;
      categoryId?: string;
      search?: string;
      mine?: boolean;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<ContestantListResponse>(
      `/competitions/${competitionId}/contestants/manage`,
      { params },
    );
  },

  get(contestantId: string) {
    return apiGet<ContestantDetail>(`/contestants/${contestantId}`);
  },

  create(competitionId: string, payload: Record<string, unknown>) {
    return apiPost<ContestantDetail>(
      `/competitions/${competitionId}/contestants`,
      payload,
    );
  },

  update(contestantId: string, payload: Record<string, unknown>) {
    return apiPatch<ContestantDetail>(`/contestants/${contestantId}`, payload);
  },

  approvals(contestantId: string) {
    return apiGet<{ items: ContestantDetail["approvals"]; count: number }>(
      `/contestants/${contestantId}/approvals`,
    );
  },

  approve(contestantId: string, payload?: Record<string, unknown>) {
    return apiPost<ContestantDetail>(
      `/contestants/${contestantId}/approve`,
      payload,
    );
  },

  reject(contestantId: string, payload?: Record<string, unknown>) {
    return apiPost<ContestantDetail>(
      `/contestants/${contestantId}/reject`,
      payload,
    );
  },

  replaceMedia(contestantId: string, payload: { items: unknown[] }) {
    return apiPut<ContestantDetail>(`/contestants/${contestantId}/media`, payload);
  },

  replaceSocialLinks(contestantId: string, payload: { items: unknown[] }) {
    return apiPut<ContestantDetail>(
      `/contestants/${contestantId}/social-links`,
      payload,
    );
  },

  registrationCode: {
    get(contestantId: string) {
      return apiGet<ContestantRegistrationCode>(
        `/contestants/${contestantId}/registration-code`,
      );
    },

    issue(
      contestantId: string,
      payload?: {
        regenerate?: boolean;
        maxRedemptions?: number;
        expiresAt?: string;
      },
    ) {
      return apiPost<ContestantRegistrationCode>(
        `/contestants/${contestantId}/registration-code/issue`,
        payload,
      );
    },

    revoke(contestantId: string) {
      return apiPost<ContestantRegistrationCode>(
        `/contestants/${contestantId}/registration-code/revoke`,
      );
    },
  },

  registrations: {
    listManageable(
      competitionId: string,
      params?: {
        status?: string;
        categoryId?: string;
        search?: string;
        submittedByMe?: boolean;
        skip?: number;
        take?: number;
      },
    ) {
      return apiGet<ContestantRegistrationListResponse>(
        `/competitions/${competitionId}/registrations/manage`,
        { params },
      );
    },

    get(competitionId: string, registrationId: string) {
      return apiGet<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations/${registrationId}`,
      );
    },

    create(competitionId: string, payload: Record<string, unknown>) {
      return apiPost<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations`,
        payload,
      );
    },

    update(
      competitionId: string,
      registrationId: string,
      payload: Record<string, unknown>,
    ) {
      return apiPatch<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations/${registrationId}`,
        payload,
      );
    },

    submit(competitionId: string, registrationId: string) {
      return apiPost<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations/${registrationId}/submit`,
      );
    },

    cancel(competitionId: string, registrationId: string) {
      return apiPost<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations/${registrationId}/cancel`,
      );
    },

    startReview(
      competitionId: string,
      registrationId: string,
      payload?: Record<string, unknown>,
    ) {
      return apiPost<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations/${registrationId}/start-review`,
        payload,
      );
    },

    approve(
      competitionId: string,
      registrationId: string,
      payload?: Record<string, unknown>,
    ) {
      return apiPost<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations/${registrationId}/approve`,
        payload,
      );
    },

    reject(
      competitionId: string,
      registrationId: string,
      payload?: Record<string, unknown>,
    ) {
      return apiPost<ContestantRegistrationDetail>(
        `/competitions/${competitionId}/registrations/${registrationId}/reject`,
        payload,
      );
    },
  },
};

export const integrationsApi = {
  settings: {
    get(competitionId: string) {
      return apiGet<CompetitionIntegrationSettings>(
        `/competitions/${competitionId}/integrations/settings`,
      );
    },

    update(
      competitionId: string,
      payload: {
        issueRegistrationCodes?: boolean;
        registrationCodeMaxRedemptions?: number;
        registrationCodeExpiresInDays?: number | null;
      },
    ) {
      return apiPatch<CompetitionIntegrationSettings>(
        `/competitions/${competitionId}/integrations/settings`,
        payload,
      );
    },
  },

  apiKeys: {
    list(competitionId: string) {
      return apiGet<CompetitionIntegrationApiKeyListResponse>(
        `/competitions/${competitionId}/integrations/api-keys`,
      );
    },

    create(
      competitionId: string,
      payload: { name: string; expiresAt?: string },
    ) {
      return apiPost<CompetitionIntegrationApiKeyCreated>(
        `/competitions/${competitionId}/integrations/api-keys`,
        payload,
      );
    },

    revoke(competitionId: string, apiKeyId: string) {
      return apiPost<CompetitionIntegrationApiKey>(
        `/competitions/${competitionId}/integrations/api-keys/${apiKeyId}/revoke`,
      );
    },
  },

  webhooks: {
    list(competitionId: string) {
      return apiGet<CompetitionIntegrationWebhookListResponse>(
        `/competitions/${competitionId}/integrations/webhooks`,
      );
    },

    create(
      competitionId: string,
      payload: {
        name: string;
        url: string;
        events: string[];
        secret?: string;
        isActive?: boolean;
      },
    ) {
      return apiPost<CompetitionIntegrationWebhookCreated>(
        `/competitions/${competitionId}/integrations/webhooks`,
        payload,
      );
    },

    update(
      competitionId: string,
      webhookId: string,
      payload: {
        name?: string;
        url?: string;
        events?: string[];
        secret?: string;
        isActive?: boolean;
      },
    ) {
      return apiPatch<CompetitionIntegrationWebhookCreated>(
        `/competitions/${competitionId}/integrations/webhooks/${webhookId}`,
        payload,
      );
    },

    remove(competitionId: string, webhookId: string) {
      return apiDelete<{ deleted: boolean; id: string }>(
        `/competitions/${competitionId}/integrations/webhooks/${webhookId}`,
      );
    },
  },
};

export const votingApi = {
  castFreeVote(payload: {
    competitionId: string;
    categoryId: string;
    contestantId: string;
    quantity?: number;
    voterEmail?: string;
    voterPhone?: string;
    shareCode?: string;
  }) {
    return apiPost<VoteReceipt>("/votes/free", payload);
  },

  castPaidVote(payload: {
    competitionId: string;
    categoryId: string;
    contestantId: string;
    quantity: number;
    shareCode?: string;
  }) {
    return apiPost<VoteReceipt>("/votes/paid", payload);
  },

  leaderboard(competitionId: string, params?: { categoryId?: string }) {
    return apiGet<CompetitionLeaderboard>(`/votes/leaderboard/${competitionId}`, {
      params,
    });
  },

  listManageableVotes(
    competitionId: string,
    params?: {
      status?: string;
      type?: string;
      categoryId?: string;
      contestantId?: string;
      search?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<ManagedVoteListResponse>(
      `/votes/manage/competition/${competitionId}`,
      { params },
    );
  },

  recomputeLeaderboard(competitionId: string) {
    return apiPost<{ queued: boolean; jobId: string; competitionId: string }>(
      `/votes/leaderboard/${competitionId}/recompute`,
    );
  },

  validateVote(voteId: string, payload?: Record<string, unknown>) {
    return apiPost<ManagedVote>(`/votes/${voteId}/validate`, payload);
  },

  flagVote(voteId: string, payload?: Record<string, unknown>) {
    return apiPost<ManagedVote>(`/votes/${voteId}/flag`, payload);
  },

  reverseVote(voteId: string, payload: { reason: string }) {
    return apiPost<ManagedVote>(`/votes/${voteId}/reverse`, payload);
  },

  settings: {
    get(competitionId: string) {
      return apiGet<CompetitionSetting>(
        `/competitions/${competitionId}/settings`,
      );
    },

    update(competitionId: string, payload: Record<string, unknown>) {
      return apiPatch<CompetitionSetting>(
        `/competitions/${competitionId}/settings`,
        payload,
      );
    },
  },

  rules: {
    list(competitionId: string) {
      return apiGet<VoteRuleListResponse>(
        `/competitions/${competitionId}/vote-rules`,
      );
    },

    create(competitionId: string, payload: Record<string, unknown>) {
      return apiPost<VoteRule>(
        `/competitions/${competitionId}/vote-rules`,
        payload,
      );
    },

    update(
      competitionId: string,
      voteRuleId: string,
      payload: Record<string, unknown>,
    ) {
      return apiPatch<VoteRule>(
        `/competitions/${competitionId}/vote-rules/${voteRuleId}`,
        payload,
      );
    },

    remove(competitionId: string, voteRuleId: string) {
      return apiDelete<{ deleted: boolean; id: string }>(
        `/competitions/${competitionId}/vote-rules/${voteRuleId}`,
      );
    },
  },
};

export const paymentsApi = {
  listPackages(
    competitionId: string,
    params?: {
      categoryId?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<VotePackageListResponse>(
      `/competitions/${competitionId}/vote-packages`,
      { params },
    );
  },

  listManageablePackages(
    competitionId: string,
    params?: {
      categoryId?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<VotePackageListResponse>(
      `/competitions/${competitionId}/vote-packages/manage`,
      { params },
    );
  },

  createPackage(competitionId: string, payload: Record<string, unknown>) {
    return apiPost<VotePackage>(
      `/competitions/${competitionId}/vote-packages`,
      payload,
    );
  },

  updatePackage(
    competitionId: string,
    votePackageId: string,
    payload: Record<string, unknown>,
  ) {
    return apiPatch<VotePackage>(
      `/competitions/${competitionId}/vote-packages/${votePackageId}`,
      payload,
    );
  },

  deletePackage(competitionId: string, votePackageId: string) {
    return apiPost<{ deleted: boolean; votePackageId: string }>(
      `/competitions/${competitionId}/vote-packages/${votePackageId}/delete`,
    );
  },

  checkout(payload: {
    competitionId: string;
    votePackageId: string;
    provider?: string;
    countryCode?: string;
    quantity?: number;
    successUrl?: string;
    cancelUrl?: string;
  }) {
    return apiPost<CheckoutSession>("/payments/checkout", payload);
  },

  myTransactions(params?: {
    status?: string;
    provider?: string;
    competitionId?: string;
    search?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<PaymentTransactionListResponse>("/payments/transactions", {
      params,
    });
  },

  getTransaction(paymentTransactionId: string) {
    return apiGet<PaymentTransaction>(
      `/payments/transactions/${paymentTransactionId}`,
    );
  },

  competitionTransactions(
    competitionId: string,
    params?: {
      status?: string;
      provider?: string;
      search?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<PaymentTransactionListResponse>(
      `/payments/manage/competition/${competitionId}`,
      { params },
    );
  },

  reconcile(
    paymentTransactionId: string,
    payload: { action: string; reason?: string },
  ) {
    return apiPost<PaymentReconciliationResult>(
      `/payments/transactions/${paymentTransactionId}/reconcile`,
      payload,
    );
  },

  refund(
    paymentTransactionId: string,
    payload: { reason: string; voteQuantity?: number },
  ) {
    return apiPost<PaymentRecoveryResult>(
      `/payments/transactions/${paymentTransactionId}/refund`,
      payload,
    );
  },

  chargeback(
    paymentTransactionId: string,
    payload: { reason: string; voteQuantity?: number },
  ) {
    return apiPost<PaymentRecoveryResult>(
      `/payments/transactions/${paymentTransactionId}/chargeback`,
      payload,
    );
  },

  wallets(competitionId?: string) {
    return apiGet<VoteWalletListResponse>("/payments/wallets/me", {
      params: { competitionId },
    });
  },

  walletTransactions(params?: {
    competitionId?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<VoteWalletTransactionListResponse>(
      "/payments/wallets/me/transactions",
      { params },
    );
  },
};

export const insightsApi = {
  overview(competitionId: string) {
    return apiGet<CompetitionOverview>(
      `/insights/competitions/${competitionId}/overview`,
    );
  },

  timeseries(competitionId: string, params?: { days?: number }) {
    return apiGet<CompetitionTimeseries>(
      `/insights/competitions/${competitionId}/timeseries`,
      { params },
    );
  },

  funnel(competitionId: string) {
    return apiGet<CompetitionFunnel>(
      `/insights/competitions/${competitionId}/funnel`,
    );
  },

  topContestants(competitionId: string) {
    return apiGet<CompetitionTopContestantList>(
      `/insights/competitions/${competitionId}/top-contestants`,
    );
  },

  exportLeaderboardUrl(competitionId: string) {
    return buildApiUrl(`/insights/competitions/${competitionId}/exports/leaderboard.csv`);
  },

  exportVotesUrl(competitionId: string) {
    return buildApiUrl(`/insights/competitions/${competitionId}/exports/votes.csv`);
  },

  exportPaymentsUrl(competitionId: string) {
    return buildApiUrl(
      `/insights/competitions/${competitionId}/exports/payments.csv`,
    );
  },
};

export const judgingApi = {
  criteria: {
    list(competitionId: string) {
      return apiGet<ScoringCriterionListResponse>(
        `/competitions/${competitionId}/scoring-criteria`,
      );
    },

    create(competitionId: string, payload: Record<string, unknown>) {
      return apiPost<ScoringCriterion>(
        `/competitions/${competitionId}/scoring-criteria`,
        payload,
      );
    },

    update(
      competitionId: string,
      criterionId: string,
      payload: Record<string, unknown>,
    ) {
      return apiPatch<ScoringCriterion>(
        `/competitions/${competitionId}/scoring-criteria/${criterionId}`,
        payload,
      );
    },

    remove(competitionId: string, criterionId: string) {
      return apiDelete<{ deleted: boolean; criterionId: string }>(
        `/competitions/${competitionId}/scoring-criteria/${criterionId}`,
      );
    },
  },

  assignments: {
    list(
      competitionId: string,
      params?: {
        categoryId?: string;
        search?: string;
        skip?: number;
        take?: number;
      },
    ) {
      return apiGet<JudgeAssignmentListResponse>(
        `/competitions/${competitionId}/judges`,
        { params },
      );
    },

    create(competitionId: string, payload: Record<string, unknown>) {
      return apiPost<JudgeAssignment>(
        `/competitions/${competitionId}/judges`,
        payload,
      );
    },

    update(
      competitionId: string,
      assignmentId: string,
      payload: Record<string, unknown>,
    ) {
      return apiPatch<JudgeAssignment>(
        `/competitions/${competitionId}/judges/${assignmentId}`,
        payload,
      );
    },

    remove(competitionId: string, assignmentId: string) {
      return apiDelete<{ deleted: boolean; assignmentId: string }>(
        `/competitions/${competitionId}/judges/${assignmentId}`,
      );
    },
  },

  myAssignments(params?: {
    competitionId?: string;
    categoryId?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<JudgeAssignmentListResponse>("/judging/assignments/me", {
      params,
    });
  },

  getWorkbench(assignmentId: string) {
    return apiGet<JudgeAssignmentWorkbench>(`/judging/assignments/${assignmentId}`);
  },

  saveDraft(
    assignmentId: string,
    contestantId: string,
    payload: {
      contestantId: string;
      comments?: string;
      items: Array<{ criterionId: string; rawScore: string; comment?: string }>;
    },
  ) {
    return apiPut<JudgeScoreCard>(
      `/judging/assignments/${assignmentId}/scorecards/${contestantId}`,
      payload,
    );
  },

  submit(
    assignmentId: string,
    contestantId: string,
    payload: {
      contestantId: string;
      comments?: string;
      items: Array<{ criterionId: string; rawScore: string; comment?: string }>;
    },
  ) {
    return apiPost<JudgeScoreCard>(
      `/judging/assignments/${assignmentId}/scorecards/${contestantId}/submit`,
      payload,
    );
  },

  getScoreCard(scoreCardId: string) {
    return apiGet<JudgeScoreCard>(`/judging/scorecards/${scoreCardId}`);
  },

  listCompetitionScoreCards(
    competitionId: string,
    params?: {
      categoryId?: string;
      judgeUserId?: string;
      status?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<JudgeScoreCardListResponse>(
      `/judging/competitions/${competitionId}/scorecards`,
      { params },
    );
  },

  lockScoreCard(competitionId: string, scoreCardId: string) {
    return apiPost<JudgeScoreCard>(
      `/judging/competitions/${competitionId}/scorecards/${scoreCardId}/lock`,
    );
  },

  voidScoreCard(
    competitionId: string,
    scoreCardId: string,
    payload: { reason?: string },
  ) {
    return apiPost<JudgeScoreCard>(
      `/judging/competitions/${competitionId}/scorecards/${scoreCardId}/void`,
      payload,
    );
  },
};

export const fraudApi = {
  listCompetitionFlags(
    competitionId: string,
    params?: {
      status?: string;
      type?: string;
      severity?: string;
      contestantId?: string;
      voteId?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<FraudFlagListResponse>(
      `/fraud/competitions/${competitionId}/flags`,
      { params },
    );
  },

  createManualFlag(competitionId: string, payload: Record<string, unknown>) {
    return apiPost<FraudFlag>(`/fraud/competitions/${competitionId}/flags`, payload);
  },

  analyzeVote(competitionId: string, voteId: string) {
    return apiPost<FraudAnalysisQueued>(
      `/fraud/competitions/${competitionId}/votes/${voteId}/analyze`,
    );
  },

  getFlag(flagId: string) {
    return apiGet<FraudFlag>(`/fraud/flags/${flagId}`);
  },

  reviewFlag(
    flagId: string,
    payload: { reviewStatus: string; notes?: string },
  ) {
    return apiPatch<FraudFlag>(`/fraud/flags/${flagId}/review`, payload);
  },
};

export const notificationsApi = {
  listMine(params?: {
    status?: string;
    channel?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<NotificationListResponse>("/notifications/me", { params });
  },

  getPreferences() {
    return apiGet<NotificationPreferenceListResponse>("/notifications/me/preferences");
  },

  upsertPreferences(
    payload: { items: Array<{ channel: string; enabled: boolean }> },
  ) {
    return apiPut<NotificationPreferenceListResponse>(
      "/notifications/me/preferences",
      payload,
    );
  },

  listCompetition(
    competitionId: string,
    params?: {
      status?: string;
      channel?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<NotificationListResponse>(
      `/notifications/manage/competition/${competitionId}`,
      { params },
    );
  },

  broadcast(competitionId: string, payload: Record<string, unknown>) {
    return apiPost<NotificationBroadcastResult>(
      `/notifications/competitions/${competitionId}/broadcast`,
      payload,
    );
  },

  get(notificationId: string) {
    return apiGet<Notification>(`/notifications/${notificationId}`);
  },

  markRead(notificationId: string) {
    return apiPost<Notification>(`/notifications/${notificationId}/read`);
  },

  cancel(notificationId: string) {
    return apiPost<Notification>(`/notifications/${notificationId}/cancel`);
  },

  retry(notificationId: string) {
    return apiPost<NotificationDeliveryQueued>(
      `/notifications/${notificationId}/retry`,
    );
  },
};

export const supportApi = {
  create(payload: {
    competitionId?: string;
    subject: string;
    body: string;
    priority?: string;
  }) {
    return apiPost<SupportTicket>("/support/tickets", payload);
  },

  listMine(params?: {
    status?: string;
    priority?: string;
    competitionId?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<SupportTicketListResponse>("/support/tickets/me", { params });
  },

  listManageable(params?: {
    status?: string;
    priority?: string;
    competitionId?: string;
    assignedToMe?: boolean;
    search?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<SupportTicketListResponse>("/support/tickets/manage", {
      params,
    });
  },

  get(ticketId: string) {
    return apiGet<SupportTicket>(`/support/tickets/${ticketId}`);
  },

  update(ticketId: string, payload: { subject?: string; body?: string }) {
    return apiPatch<SupportTicket>(`/support/tickets/${ticketId}`, payload);
  },

  assign(ticketId: string, payload: { assigneeId?: string | null; note?: string }) {
    return apiPost<SupportTicket>(`/support/tickets/${ticketId}/assign`, payload);
  },

  updateStatus(
    ticketId: string,
    payload: { status: string; priority?: string; note?: string },
  ) {
    return apiPost<SupportTicket>(`/support/tickets/${ticketId}/status`, payload);
  },
};

export const adminApi = {
  listUsers(params?: {
    search?: string;
    role?: string;
    status?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<AdminUserListResponse>("/admin/users", { params });
  },

  getUser(userId: string) {
    return apiGet<AdminUser>(`/admin/users/${userId}`);
  },

  updateUser(
    userId: string,
    payload: { role?: string; status?: string; note?: string },
  ) {
    return apiPatch<AdminUser>(`/admin/users/${userId}`, payload);
  },

  listAuditLogs(params?: {
    entityType?: string;
    actorType?: string;
    actorUserId?: string;
    competitionId?: string;
    action?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<AuditLogListResponse>("/admin/audit-logs", { params });
  },

  listCompetitionAuditLogs(
    competitionId: string,
    params?: {
      entityType?: string;
      actorUserId?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<AuditLogListResponse>(
      `/admin/audit-logs/competition/${competitionId}`,
      { params },
    );
  },

  getEntityAuditLogs(
    entityType: AuditEntityType,
    entityId: string,
    params?: { skip?: number; take?: number },
  ) {
    return apiGet<AuditLogListResponse>(
      `/admin/audit-logs/entity/${entityType}/${entityId}`,
      { params },
    );
  },

  exportAuditLogsUrl(params?: {
    entityType?: string;
    actorType?: string;
    actorUserId?: string;
    competitionId?: string;
    action?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    skip?: number;
    take?: number;
  }) {
    const searchParams = new URLSearchParams();

    Object.entries(params ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.set(key, String(value));
      }
    });

    const query = searchParams.toString();
    return buildApiUrl(`/admin/audit-logs/export.csv${query ? `?${query}` : ""}`);
  },
};

export const platformApi = {
  getTheme() {
    return apiGet<PlatformThemeSetting>("/platform/theme");
  },

  updateTheme(payload: { siteTheme: PlatformThemeSetting["siteTheme"] }) {
    return apiPatch<PlatformThemeSetting>("/platform/theme", payload);
  },
};

export const mediaApi = {
  initiateUpload(payload: {
    provider?: string;
    type: string;
    originalFilename: string;
    mimeType?: string;
    byteSize?: number;
    competitionId?: string;
    contestantId?: string;
    purpose?: string;
  }) {
    return apiPost<MediaUploadTarget>("/media/uploads/initiate", payload);
  },

  completeUpload(assetId: string, payload: Record<string, unknown>) {
    return apiPost<MediaAsset>(`/media/assets/${assetId}/complete`, payload);
  },

  listMine(params?: {
    competitionId?: string;
    status?: string;
    type?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<MediaAssetListResponse>("/media/assets/me", { params });
  },

  listCompetition(
    competitionId: string,
    params?: {
      status?: string;
      type?: string;
      contestantId?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return apiGet<MediaAssetListResponse>(
      `/media/assets/manage/competition/${competitionId}`,
      { params },
    );
  },

  get(assetId: string) {
    return apiGet<MediaAsset>(`/media/assets/${assetId}`);
  },

  createAccessLink(assetId: string) {
    return apiPost<MediaAssetAccessLink>(`/media/assets/${assetId}/access-link`);
  },

  delete(assetId: string) {
    return apiPost<MediaAssetDeletionResult>(`/media/assets/${assetId}/delete`);
  },

  resolveAccessUrl(token: string) {
    return buildApiUrl(`/media/access/${token}`);
  },
};

export const lifecycleApi = {
  previewCompetition(competitionId: string) {
    return apiGet<CompetitionLifecycleRunResult>(
      `/lifecycle/competitions/${competitionId}/preview`,
    );
  },

  runCompetition(competitionId: string) {
    return apiPost<CompetitionLifecycleRunResult>(
      `/lifecycle/competitions/${competitionId}/run`,
    );
  },

  runDue() {
    return apiPost<CompetitionLifecycleRunResult>("/lifecycle/run-due");
  },
};

export const moderationApi = {
  listActions(params?: {
    competitionId?: string;
    contestantId?: string;
    action?: string;
    skip?: number;
    take?: number;
  }) {
    return apiGet<ModerationActionListResponse>("/moderation/actions", {
      params,
    });
  },

  disqualifyContestant(
    contestantId: string,
    payload: { reason?: string; details?: Record<string, unknown> },
  ) {
    return apiPost<ModerationAction>(
      `/moderation/contestants/${contestantId}/disqualify`,
      payload,
    );
  },

  reinstateContestant(
    contestantId: string,
    payload: { reason?: string; details?: Record<string, unknown> },
  ) {
    return apiPost<ModerationAction>(
      `/moderation/contestants/${contestantId}/reinstate`,
      payload,
    );
  },

  archiveContestant(
    contestantId: string,
    payload: { reason?: string; details?: Record<string, unknown> },
  ) {
    return apiPost<ModerationAction>(
      `/moderation/contestants/${contestantId}/archive`,
      payload,
    );
  },
};
