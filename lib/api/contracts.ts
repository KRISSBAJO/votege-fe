export type UserRole =
  | "SITE_ADMIN"
  | "ORGANIZER"
  | "ORGANIZER_STAFF"
  | "CONTESTANT"
  | "JUDGE"
  | "VOTER"
  | "MODERATOR"
  | "SUPPORT";

export type UserStatus =
  | "ACTIVE"
  | "INVITED"
  | "SUSPENDED"
  | "DISABLED"
  | "PENDING_VERIFICATION";

export type CompetitionStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "REGISTRATION_OPEN"
  | "REGISTRATION_CLOSED"
  | "VOTING_OPEN"
  | "VOTING_PAUSED"
  | "VOTING_CLOSED"
  | "JUDGING_OPEN"
  | "JUDGING_CLOSED"
  | "COMPLETED"
  | "ARCHIVED"
  | "CANCELLED";

export type CompetitionVisibility = "PUBLIC" | "UNLISTED" | "PRIVATE";
export type RegistrationMode =
  | "OPEN_SELF_SERVICE"
  | "ADMIN_ONLY"
  | "INVITE_ONLY"
  | "REVIEW_REQUIRED";
export type VotingMode =
  | "FREE_ONLY"
  | "PAID_ONLY"
  | "FREE_AND_PAID"
  | "JUDGES_ONLY"
  | "HYBRID";
export type ResultsVisibility =
  | "HIDDEN"
  | "RANK_ONLY"
  | "SCORE_ONLY"
  | "FULL_PUBLIC";
export type ContestantStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN"
  | "DISQUALIFIED"
  | "ARCHIVED";
export type ContestantRegistrationStatus =
  | "STARTED"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";
export type Gender = "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
export type MediaType = "IMAGE" | "VIDEO" | "AUDIO" | "DOCUMENT";
export type MediaProvider = "S3" | "CLOUDINARY";
export type MediaAssetStatus = "PENDING" | "READY" | "FAILED" | "DELETED";
export type SocialPlatform =
  | "FACEBOOK"
  | "INSTAGRAM"
  | "TIKTOK"
  | "X"
  | "YOUTUBE"
  | "WHATSAPP"
  | "TELEGRAM"
  | "WEBSITE"
  | "OTHER";
export type VoteStatus =
  | "PENDING"
  | "VALID"
  | "FLAGGED"
  | "REVERSED"
  | "VOIDED"
  | "REFUNDED";
export type VoteType = "FREE" | "PAID" | "BONUS" | "JUDGE" | "ADMIN_ADJUSTMENT";
export type VerificationMethod =
  | "NONE"
  | "EMAIL_OTP"
  | "PHONE_OTP"
  | "MAGIC_LINK"
  | "GOOGLE"
  | "FACEBOOK"
  | "APPLE"
  | "MANUAL_ADMIN";
export type PaymentProvider =
  | "STRIPE"
  | "PAYSTACK"
  | "FLUTTERWAVE"
  | "PAYPAL"
  | "MANUAL";
export type PaymentStatus =
  | "PENDING"
  | "PROCESSING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "CHARGEBACK";
export type PaymentPurpose =
  | "VOTE_PURCHASE"
  | "CONTESTANT_REGISTRATION"
  | "COMPETITION_PLAN"
  | "SPONSORSHIP"
  | "OTHER";
export type JudgeScoreStatus = "DRAFT" | "SUBMITTED" | "LOCKED" | "VOIDED";
export type FraudFlagType =
  | "DUPLICATE_IDENTITY"
  | "DUPLICATE_DEVICE"
  | "DUPLICATE_IP"
  | "SUSPICIOUS_VELOCITY"
  | "VPN_PROXY_RISK"
  | "DISPOSABLE_EMAIL"
  | "PAYMENT_RISK"
  | "MANUAL_REVIEW"
  | "BULK_VOTING_PATTERN"
  | "GEO_MISMATCH"
  | "RULE_VIOLATION";
export type FraudFlagSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type FraudReviewStatus =
  | "OPEN"
  | "UNDER_REVIEW"
  | "CONFIRMED"
  | "DISMISSED"
  | "RESOLVED";
export type NotificationChannel = "EMAIL" | "SMS" | "PUSH" | "IN_APP" | "WEBHOOK";
export type NotificationStatus = "QUEUED" | "SENT" | "FAILED" | "CANCELLED";
export type AuditActorType = "USER" | "SYSTEM" | "API" | "WEBHOOK";
export type AuditEntityType =
  | "USER"
  | "ORGANIZATION"
  | "COMPETITION"
  | "CATEGORY"
  | "CONTESTANT"
  | "VOTE"
  | "PAYMENT"
  | "JUDGE_SCORE"
  | "FRAUD_FLAG"
  | "LEADERBOARD"
  | "NOTIFICATION"
  | "SETTINGS"
  | "OTHER";

export interface ApiMeta {
  requestId?: string;
  [key: string]: unknown;
}

export interface ApiEnvelope<TData> {
  success: boolean;
  message: string | string[];
  data: TData;
  meta?: ApiMeta;
  timestamp: string;
}

export interface AuthUser {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  username?: string | null;
  email?: string | null;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface AuthSessionInfo {
  id: string;
  familyId: string;
  isCurrent: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
  expiresAt: string;
  lastUsedAt?: string | null;
  revokedAt?: string | null;
  revokedReason?: string | null;
  createdAt: string;
}

export interface AuthSession {
  user: AuthUser;
  sessionId: string;
  session: AuthSessionInfo;
  accessTokenTtl: string;
  refreshTokenTtl: string;
  emailVerificationRequired: boolean;
}

export interface AuthSessionList {
  currentSessionId: string;
  sessions: AuthSessionInfo[];
}

export interface PermissionSnapshot {
  role: UserRole;
  permissions: string[];
}

export interface PlatformThemeSetting {
  siteTheme: "sage" | "ocean" | "sunset" | "slate" | "familyGlow";
  updatedAt: string;
}

export interface OtpDispatchResponse {
  accepted: boolean;
  purpose: string;
  deliveryChannel: string;
  ttlMinutes: number;
  cooldownSeconds: number;
  destinationMasked?: string | null;
}

export interface PasswordResetResult {
  passwordReset: boolean;
  sessionsRevoked: number;
}

export interface SessionRevokeResult {
  revoked: boolean;
  sessionId?: string;
  count?: number;
}

export interface EmailVerificationResult {
  emailVerified: boolean;
  verifiedAt: string;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  ownerUserId?: string | null;
  isActive: boolean;
  membersCount: number;
  competitionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationDetail extends OrganizationSummary {
  logoUrl?: string | null;
  websiteUrl?: string | null;
  supportEmail?: string | null;
  supportPhone?: string | null;
  createdById?: string | null;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  role: UserRole;
  title?: string | null;
  isActive: boolean;
  isOwner: boolean;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  username?: string | null;
  email?: string | null;
  invitedAt?: string | null;
  joinedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationListResponse {
  items: OrganizationSummary[];
  count: number;
  skip: number;
  take: number;
}

export interface OrganizationMemberListResponse {
  items: OrganizationMember[];
  count: number;
}

export interface CategorySummary {
  id: string;
  competitionId: string;
  name: string;
  slug: string;
  description?: string | null;
  coverImageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  votePrice?: string | null;
  freeVoteLimit: number;
  maxContestants?: number | null;
  publicVoteWeight?: string | null;
  judgeVoteWeight?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompetitionSummary {
  id: string;
  title: string;
  slug: string;
  shortDescription?: string | null;
  bannerImageUrl?: string | null;
  thumbnailUrl?: string | null;
  organizationId?: string | null;
  ownerId?: string | null;
  createdById?: string | null;
  status: CompetitionStatus;
  visibility: CompetitionVisibility;
  registrationMode: RegistrationMode;
  votingMode: VotingMode;
  resultsVisibility: ResultsVisibility;
  timezone: string;
  currency: string;
  locale?: string | null;
  registrationStartAt?: string | null;
  registrationEndAt?: string | null;
  votingStartAt?: string | null;
  votingEndAt?: string | null;
  judgingStartAt?: string | null;
  judgingEndAt?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompetitionDetail extends CompetitionSummary {
  description?: string | null;
  rulesText?: string | null;
  allowLeaderboard: boolean;
  requireVoterAccount: boolean;
  requireFreeVoteVerification: boolean;
  allowPublicProfiles: boolean;
  showExactVoteCount: boolean;
  showRankOnly: boolean;
  allowContestantSharing: boolean;
  enablePaidVoting: boolean;
  enableJudgeScoring: boolean;
  categories: CategorySummary[];
}

export interface CompetitionFaq {
  id: string;
  competitionId: string;
  question: string;
  answer: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompetitionFaqListResponse {
  items: CompetitionFaq[];
  count: number;
}

export interface CompetitionAnnouncement {
  id: string;
  competitionId: string;
  title: string;
  body: string;
  isPublished: boolean;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompetitionAnnouncementListResponse {
  items: CompetitionAnnouncement[];
  count: number;
}

export type ContestantRegistrationCodeStatus =
  | "NOT_ISSUED"
  | "ISSUED"
  | "REVOKED"
  | "EXPIRED"
  | "EXHAUSTED";

export interface CompetitionIntegrationSettings {
  competitionId: string;
  issueRegistrationCodes: boolean;
  registrationCodeMaxRedemptions: number;
  registrationCodeExpiresInDays?: number | null;
  activeApiKeys: number;
  activeWebhooks: number;
  issuedCodes: number;
  redeemedCodes: number;
}

export interface CompetitionIntegrationApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  revokedAt?: string | null;
  createdById?: string | null;
  createdAt: string;
}

export interface CompetitionIntegrationApiKeyCreated
  extends CompetitionIntegrationApiKey {
  rawApiKey: string;
}

export interface CompetitionIntegrationApiKeyListResponse {
  items: CompetitionIntegrationApiKey[];
  count: number;
}

export interface CompetitionIntegrationWebhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  isActive: boolean;
  lastDeliveredAt?: string | null;
  lastEventType?: string | null;
  lastResponseStatus?: number | null;
  lastError?: string | null;
  createdById?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompetitionIntegrationWebhookCreated
  extends CompetitionIntegrationWebhook {
  generatedSecret?: string | null;
}

export interface CompetitionIntegrationWebhookListResponse {
  items: CompetitionIntegrationWebhook[];
  count: number;
}

export interface CompetitionListResponse {
  items: CompetitionSummary[];
  count: number;
  skip: number;
  take: number;
}

export interface ContestantMedia {
  id?: string;
  mediaAssetId?: string | null;
  assetId?: string | null;
  type: MediaType;
  url?: string | null;
  thumbnailUrl?: string | null;
  title?: string | null;
  caption?: string | null;
  sortOrder: number;
  isPrimary: boolean;
  createdAt?: string;
}

export interface ContestantSocialLink {
  id?: string;
  platform: SocialPlatform;
  url?: string | null;
  handle?: string | null;
  createdAt?: string;
}

export interface ContestantApproval {
  id: string;
  action: string;
  notes?: string | null;
  actionById?: string | null;
  createdAt: string;
}

export interface ContestantSummary {
  id: string;
  competitionId: string;
  competitionTitle?: string | null;
  competitionSlug?: string | null;
  competitionBannerImageUrl?: string | null;
  categoryId: string;
  categoryName?: string | null;
  userId?: string | null;
  fullName: string;
  displayName: string;
  slug: string;
  email?: string | null;
  phone?: string | null;
  gender?: Gender | null;
  dateOfBirth?: string | null;
  bio?: string | null;
  profileImageUrl?: string | null;
  coverImageUrl?: string | null;
  introVideoUrl?: string | null;
  schoolName?: string | null;
  churchName?: string | null;
  departmentName?: string | null;
  location?: string | null;
  socialDisplayText?: string | null;
  contestantNumber?: string | null;
  shareCode?: string | null;
  status: ContestantStatus;
  approvalReason?: string | null;
  disqualifiedReason?: string | null;
  withdrawnReason?: string | null;
  approvedAt?: string | null;
  approvedById?: string | null;
  rejectedAt?: string | null;
  rejectedById?: string | null;
  totalVotesCached: number;
  totalFreeVotesCached: number;
  totalPaidVotesCached: number;
  totalJudgeScoreCached: string;
  finalScoreCached: string;
  rankCached?: number | null;
  profileViews: number;
  shareClicks: number;
  shareConversions: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContestantDetail extends ContestantSummary {
  media: ContestantMedia[];
  socialLinks: ContestantSocialLink[];
  approvals: ContestantApproval[];
  registrationId?: string | null;
  registrationStatus?: string | null;
}

export interface ContestantListResponse {
  items: ContestantSummary[];
  count: number;
  skip: number;
  take: number;
}

export interface ContestantRegistrationSummary {
  id: string;
  competitionId: string;
  competitionTitle?: string | null;
  competitionSlug?: string | null;
  competitionBannerImageUrl?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  contestantId?: string | null;
  submittedByUserId?: string | null;
  status: ContestantRegistrationStatus;
  fullName?: string | null;
  displayName?: string | null;
  email?: string | null;
  phone?: string | null;
  bio?: string | null;
  gender?: Gender | null;
  dateOfBirth?: string | null;
  profileImageUrl?: string | null;
  coverImageUrl?: string | null;
  introVideoUrl?: string | null;
  schoolName?: string | null;
  churchName?: string | null;
  departmentName?: string | null;
  location?: string | null;
  socialDisplayText?: string | null;
  slug?: string | null;
  contestantNumber?: string | null;
  shareCode?: string | null;
  notes?: string | null;
  startedAt: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewedById?: string | null;
}

export interface ContestantRegistrationDetail
  extends ContestantRegistrationSummary {
  payloadJson?: Record<string, unknown> | null;
  media: ContestantMedia[];
  socialLinks: ContestantSocialLink[];
  canEdit: boolean;
  canReview: boolean;
}

export interface ContestantRegistrationListResponse {
  items: ContestantRegistrationSummary[];
  count: number;
  skip: number;
  take: number;
}

export interface ContestantRegistrationCodeRedemption {
  id: string;
  apiKeyId?: string | null;
  externalApp?: string | null;
  externalReference?: string | null;
  externalUserId?: string | null;
  externalTicketId?: string | null;
  requestIp?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ContestantRegistrationCode {
  contestantId: string;
  competitionId: string;
  status: ContestantRegistrationCodeStatus;
  code?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  revokedAt?: string | null;
  lastRedeemedAt?: string | null;
  redemptionCount: number;
  maxRedemptions: number;
  remainingRedemptions: number;
  qrValue?: string | null;
  recentRedemptions: ContestantRegistrationCodeRedemption[];
}

export interface VoteReceipt {
  voteId: string;
  competitionId: string;
  categoryId: string;
  contestantId: string;
  status: VoteStatus;
  quantity: number;
  verificationRequired: boolean;
  walletBalanceAfter?: number | null;
}

export interface ManagedVote {
  id: string;
  competitionId: string;
  categoryId: string;
  contestantId: string;
  contestantName: string;
  userId?: string | null;
  voteSessionId?: string | null;
  type: VoteType;
  status: VoteStatus;
  quantity: number;
  verificationMethod: VerificationMethod;
  paymentTransactionId?: string | null;
  voteBundlePurchaseId?: string | null;
  sourceShareLinkId?: string | null;
  voterEmail?: string | null;
  voterPhone?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  notes?: string | null;
  createdAt: string;
  validatedAt?: string | null;
  reversedAt?: string | null;
  reversedReason?: string | null;
}

export interface ManagedVoteListResponse {
  items: ManagedVote[];
  count: number;
  skip: number;
  take: number;
}

export interface LeaderboardEntry {
  contestantId: string;
  contestantName: string;
  categoryId: string;
  profileImageUrl?: string | null;
  rank?: number | null;
  totalVotes: number;
  freeVotes: number;
  paidVotes: number;
  judgeScore: string;
  finalScore: string;
}

export interface CategoryLeaderboard {
  categoryId: string;
  categoryName: string;
  entries: LeaderboardEntry[];
}

export interface CompetitionLeaderboard {
  competitionId: string;
  categories: CategoryLeaderboard[];
}

export interface CompetitionSetting {
  id: string;
  competitionId: string;
  freeVotesPerCompetition: number;
  freeVotesPerCategory: number;
  freeVotesPerContestant: number;
  allowRepeatPaidVoting: boolean;
  minPaidVotesPerPurchase: number;
  maxPaidVotesPerPurchase?: number | null;
  allowAnonymousPaidVotes: boolean;
  allowAnonymousFreeVotes: boolean;
  blockVPN: boolean;
  blockDisposableEmail: boolean;
  requireCaptcha: boolean;
  velocityLimitPerMinute: number;
  velocityLimitPerHour: number;
  ipVoteThresholdPerDay: number;
  deviceVoteThresholdPerDay: number;
  leaderboardRefreshSeconds: number;
  finalResultLockEnabled: boolean;
  autoPublishWinners: boolean;
  requireContestantApproval: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VoteRule {
  id: string;
  competitionId: string;
  name: string;
  description?: string | null;
  appliesToCategoryId?: string | null;
  freeVotesPerUser: number;
  freeVotesPerContestant: number;
  freeVotesPerCategory: number;
  paidVotesAllowed: boolean;
  maxVotesPerUser?: number | null;
  maxVotesPerDay?: number | null;
  requiresVerification: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VoteRuleListResponse {
  items: VoteRule[];
  count: number;
}

export interface VotePackage {
  id: string;
  competitionId: string;
  categoryId?: string | null;
  name: string;
  description?: string | null;
  votes: number;
  price: string;
  currency: string;
  bonusVotes: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface VotePackageListResponse {
  items: VotePackage[];
  count: number;
  skip: number;
  take: number;
}

export interface CheckoutSession {
  paymentTransactionId: string;
  provider: PaymentProvider;
  status: PaymentStatus;
  checkoutUrl: string;
  externalReference: string;
  providerReference?: string | null;
  amount: string;
  currency: string;
}

export interface PaymentTransaction {
  id: string;
  userId?: string | null;
  competitionId?: string | null;
  provider: PaymentProvider;
  purpose: PaymentPurpose;
  status: PaymentStatus;
  amount: string;
  currency: string;
  providerReference?: string | null;
  externalReference?: string | null;
  checkoutUrl?: string | null;
  buyerEmail?: string | null;
  buyerPhone?: string | null;
  buyerName?: string | null;
  votePackageId?: string | null;
  contestantId?: string | null;
  quantity?: number | null;
  fulfilled: boolean;
  paidAt?: string | null;
  failedAt?: string | null;
  refundedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransactionListResponse {
  items: PaymentTransaction[];
  count: number;
  skip: number;
  take: number;
}

export interface PaymentReconciliationResult {
  paymentTransactionId: string;
  status: PaymentStatus;
  queuedFulfillment: boolean;
}

export interface PaymentRecoveryResult {
  paymentTransactionId: string;
  status: PaymentStatus;
  recoveredVoteQuantity: number;
  unresolvedVoteQuantity: number;
  walletBalanceAfter?: number | null;
  manualReviewRequired: boolean;
}

export interface VoteWallet {
  id: string;
  userId: string;
  competitionId?: string | null;
  balance: number;
  lifetimePurchased: number;
  lifetimeUsed: number;
  createdAt: string;
  updatedAt: string;
}

export interface VoteWalletListResponse {
  items: VoteWallet[];
  count: number;
}

export interface VoteWalletTransaction {
  id: string;
  walletId: string;
  userId: string;
  paymentTransactionId?: string | null;
  voteId?: string | null;
  direction: string;
  quantity: number;
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface VoteWalletTransactionListResponse {
  items: VoteWalletTransaction[];
  count: number;
  skip: number;
  take: number;
}

export interface CompetitionOverview {
  competitionId: string;
  title: string;
  status: CompetitionStatus;
  visibility: CompetitionVisibility;
  contestants: {
    total: number;
    approved: number;
    pendingReview: number;
    rejected: number;
    disqualified: number;
  };
  registrations: {
    started: number;
    submitted: number;
    underReview: number;
    approved: number;
    rejected: number;
    cancelled: number;
  };
  votes: {
    total: number;
    free: number;
    paid: number;
    flagged: number;
    reversed: number;
    sessions: number;
  };
  payments: {
    paidTransactions: number;
    refundedTransactions: number;
    chargebackTransactions: number;
    grossRevenue: string;
    refundedRevenue: string;
    netRevenue: string;
  };
  judging: {
    assignments: number;
    submittedScorecards: number;
    lockedScorecards: number;
  };
  sharing: {
    links: number;
    clicks: number;
    referralConversions: number;
  };
}

export interface CompetitionTopContestant {
  contestantId: string;
  displayName: string;
  categoryId: string;
  categoryName: string;
  profileImageUrl?: string | null;
  rank: number | null;
  totalVotes: number;
  paidVotes: number;
  judgeScore: string;
  finalScore: string;
}

export interface CompetitionTopContestantList {
  items: CompetitionTopContestant[];
  count: number;
}

export interface CompetitionTimeseriesPoint {
  date: string;
  votes: number;
  paidVotes: number;
  registrations: number;
  shareClicks: number;
  paidRevenue: string;
  refunds: string;
}

export interface CompetitionTimeseries {
  competitionId: string;
  days: number;
  items: CompetitionTimeseriesPoint[];
}

export interface CompetitionFunnel {
  competitionId: string;
  registrationStarted: number;
  registrationSubmitted: number;
  registrationApproved: number;
  contestantsApproved: number;
  shareClicks: number;
  referralConversions: number;
  totalVotes: number;
  paidVoteQuantity: number;
  paidTransactions: number;
}

export interface ScoringCriterion {
  id: string;
  competitionId: string;
  categoryId?: string | null;
  name: string;
  description?: string | null;
  maxScore: string;
  weight: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScoringCriterionListResponse {
  items: ScoringCriterion[];
  count: number;
}

export interface JudgeAssignment {
  id: string;
  competitionId: string;
  categoryId?: string | null;
  judgeUserId: string;
  judgeName: string;
  judgeEmail?: string | null;
  categoryName?: string | null;
  isActive: boolean;
  assignedAt: string;
  createdAt: string;
}

export interface JudgeAssignmentListResponse {
  items: JudgeAssignment[];
  count: number;
  skip: number;
  take: number;
}

export interface JudgingWorkbenchContestant {
  contestantId: string;
  contestantName: string;
  categoryId: string;
  categoryName?: string | null;
  scoreCardId?: string | null;
  scoreStatus?: JudgeScoreStatus | null;
  weightedScore?: string | null;
  submittedAt?: string | null;
  lockedAt?: string | null;
}

export interface JudgeAssignmentWorkbench {
  assignment: JudgeAssignment;
  criteria: ScoringCriterion[];
  contestants: JudgingWorkbenchContestant[];
}

export interface JudgeScoreItem {
  id: string;
  criterionId: string;
  criterionName: string;
  criterionMaxScore: string;
  criterionWeight: string;
  rawScore: string;
  weightedScore: string;
  comment?: string | null;
}

export interface JudgeScoreCard {
  id: string;
  competitionId: string;
  categoryId: string;
  contestantId: string;
  contestantName: string;
  judgeAssignmentId: string;
  judgeUserId: string;
  totalRawScore: string;
  normalizedScore: string;
  weightedScore: string;
  comments?: string | null;
  status: JudgeScoreStatus;
  submittedAt?: string | null;
  lockedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items: JudgeScoreItem[];
}

export interface JudgeScoreCardListResponse {
  items: JudgeScoreCard[];
  count: number;
  skip: number;
  take: number;
}

export interface FraudFlag {
  id: string;
  competitionId?: string | null;
  voteId?: string | null;
  userId?: string | null;
  contestantId?: string | null;
  deviceFingerprintId?: string | null;
  createdById?: string | null;
  type: FraudFlagType;
  severity: FraudFlagSeverity;
  reviewStatus: FraudReviewStatus;
  title: string;
  description?: string | null;
  evidence?: Record<string, unknown> | null;
  score?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  resolvedAt?: string | null;
}

export interface FraudFlagListResponse {
  items: FraudFlag[];
  count: number;
  skip: number;
  take: number;
}

export interface FraudAnalysisQueued {
  queued: boolean;
  jobId: string;
  voteId: string;
}

export interface Notification {
  id: string;
  userId?: string | null;
  competitionId?: string | null;
  channel: NotificationChannel;
  status: NotificationStatus;
  subject?: string | null;
  title?: string | null;
  body: string;
  payload?: Record<string, unknown> | null;
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  sentAt?: string | null;
  failedAt?: string | null;
  readAt?: string | null;
  cancelledAt?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  items: Notification[];
  count: number;
  skip: number;
  take: number;
}

export interface NotificationPreference {
  channel: NotificationChannel;
  enabled: boolean;
}

export interface NotificationPreferenceListResponse {
  items: NotificationPreference[];
  count: number;
}

export interface NotificationBroadcastResult {
  competitionId: string;
  channel: NotificationChannel;
  audience: string;
  createdCount: number;
  queuedCount: number;
  skippedCount: number;
}

export interface NotificationDeliveryQueued {
  queued: boolean;
  notificationId: string;
  jobId: string;
}

export interface SupportTicket {
  id: string;
  competitionId?: string | null;
  requesterId?: string | null;
  assigneeId?: string | null;
  subject: string;
  body: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketListResponse {
  items: SupportTicket[];
  count: number;
  skip: number;
  take: number;
}

export interface AdminUser {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  lastLoginAt?: string | null;
  failedLoginCount: number;
  suspendedAt?: string | null;
  disabledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserListResponse {
  items: AdminUser[];
  count: number;
  skip: number;
  take: number;
}

export interface AuditLog {
  id: string;
  competitionId?: string | null;
  actorType: AuditActorType;
  actorUserId?: string | null;
  entityType: AuditEntityType;
  entityId: string;
  action: string;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export interface AuditLogListResponse {
  items: AuditLog[];
  count: number;
  skip: number;
  take: number;
}

export interface MediaAsset {
  id: string;
  ownerUserId: string;
  competitionId?: string | null;
  contestantId?: string | null;
  provider: MediaProvider;
  type: MediaType;
  status: MediaAssetStatus;
  originalFilename?: string | null;
  mimeType?: string | null;
  byteSize?: number | null;
  width?: number | null;
  height?: number | null;
  durationSeconds?: number | null;
  storageKey?: string | null;
  bucket?: string | null;
  version?: string | null;
  secureUrl?: string | null;
  publicUrl?: string | null;
  thumbnailUrl?: string | null;
  etag?: string | null;
  metadata?: Record<string, unknown> | null;
  uploadedAt?: string | null;
  completedAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetListResponse {
  items: MediaAsset[];
  count: number;
  skip: number;
  take: number;
}

export interface MediaUploadTarget {
  asset: MediaAsset;
  provider: MediaProvider;
  method: "PUT" | "POST";
  uploadUrl: string;
  headers?: Record<string, string>;
  formFields?: Record<string, string>;
  fileFieldName?: string;
  expiresAt: string;
}

export interface MediaAssetDeletionResult {
  assetId: string;
  deleted: boolean;
  remoteDeleted: boolean;
  status: MediaAssetStatus;
}

export interface MediaAssetAccessLink {
  assetId: string;
  accessUrl: string;
  expiresAt: string;
}

export interface CompetitionLifecycleTransition {
  competitionId: string;
  title: string;
  fromStatus: CompetitionStatus;
  toStatus: CompetitionStatus;
  reason: string;
  effectiveAt: string;
}

export interface CompetitionLifecycleRunResult {
  scanned: number;
  changed: number;
  items: CompetitionLifecycleTransition[];
}

export interface ModerationAction {
  id: string;
  competitionId?: string | null;
  contestantId?: string | null;
  performedById?: string | null;
  action: string;
  reason?: string | null;
  details?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ModerationActionListResponse {
  items: ModerationAction[];
  count: number;
  skip: number;
  take: number;
}
