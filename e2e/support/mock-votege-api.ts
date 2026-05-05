import type { Page, Request, Route } from "@playwright/test";

type MockSessionOptions = {
  role?: string;
  permissions?: string[];
  email?: string;
  firstName?: string;
  lastName?: string;
};

const API_BASE_PATTERN = /http:\/\/localhost:(5030|5040)\/api\/v1\/.*/;
const CORS_HEADERS = {
  "access-control-allow-origin": "http://127.0.0.1:3001",
  "access-control-allow-credentials": "true",
  "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
  "access-control-allow-headers": "content-type",
};

function apiEnvelope<T>(data: T) {
  return {
    success: true,
    message: "ok",
    data,
    timestamp: new Date().toISOString(),
  };
}

function listResponse<T>(items: T[]) {
  return {
    items,
    count: items.length,
    skip: 0,
    take: items.length,
  };
}

function readJsonBody(request: Request) {
  try {
    return request.postDataJSON() as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function fulfillJson(route: Route, data: unknown, status = 200) {
  await route.fulfill({
    status,
    headers: {
      ...CORS_HEADERS,
      "content-type": "application/json",
    },
    body: JSON.stringify(apiEnvelope(data)),
  });
}

async function fulfillText(
  route: Route,
  body: string,
  contentType = "text/plain; charset=utf-8",
  status = 200,
) {
  await route.fulfill({
    status,
    headers: {
      ...CORS_HEADERS,
      "content-type": contentType,
    },
    body,
  });
}

function matchesSearch(value: string | null | undefined, search: string | null) {
  if (!search) {
    return true;
  }

  return (value ?? "").toLowerCase().includes(search.toLowerCase());
}

export async function mockVotegeApi(
  page: Page,
  options: MockSessionOptions = {},
) {
  const now = "2026-04-23T18:00:00.000Z";
  const bannerImage =
    "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%235f673d'/%3E%3Cstop offset='100%25' stop-color='%23b88c2a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1200' height='800' fill='url(%23g)'/%3E%3Ctext x='80' y='420' fill='white' font-size='72' font-family='Arial, sans-serif'%3EVotege Showcase%3C/text%3E%3C/svg%3E";
  const portraitImage =
    "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23ded7bb'/%3E%3Ccircle cx='300' cy='220' r='120' fill='%235f673d' opacity='0.22'/%3E%3Crect x='150' y='360' width='300' height='150' rx='75' fill='%235f673d' opacity='0.22'/%3E%3C/svg%3E";
  const sessionUser = {
    id: "usr_1",
    firstName: options.firstName ?? "Votege",
    lastName: options.lastName ?? "Tester",
    fullName: `${options.firstName ?? "Votege"} ${options.lastName ?? "Tester"}`,
    username: "votege-tester",
    email: options.email ?? "tester@votege.local",
    role: options.role ?? "SITE_ADMIN",
    status: "ACTIVE",
    emailVerified: true,
    phoneVerified: false,
    createdAt: now,
  };

  const permissions =
    options.permissions ??
    [
      "COMPETITION_MANAGE",
      "COMPETITION_SETTINGS_MANAGE",
      "VOTE_RULE_MANAGE",
      "LEADERBOARD_MANAGE",
      "CONTESTANT_REVIEW",
      "PAYMENT_MANAGE",
      "FRAUD_REVIEW",
      "MODERATION_MANAGE",
      "AUDIT_LOG_READ",
    ];

  const categories = [
    {
      id: "cat_main",
      competitionId: "cmp_live",
      name: "Main stage",
      slug: "main-stage",
      description: "Primary contestant track.",
      coverImageUrl: bannerImage,
      sortOrder: 0,
      isActive: true,
      votePrice: "100.00",
      freeVoteLimit: 1,
      maxContestants: 50,
      publicVoteWeight: "50.00",
      judgeVoteWeight: "50.00",
      createdAt: now,
      updatedAt: now,
    },
  ];

  let competition = {
    id: "cmp_live",
    title: "Campus Face Showcase 2026",
    slug: "campus-face-showcase-2026",
    shortDescription: "A polished public competition page ready for discovery and voting.",
    description:
      "Votege connects public discovery, live voting, contestant registration, and operations monitoring in one competition workspace.",
    bannerImageUrl: bannerImage,
    thumbnailUrl: bannerImage,
    organizationId: "org_1",
    ownerId: "usr_organizer",
    createdById: "usr_organizer",
    status: "VOTING_OPEN",
    visibility: "PUBLIC",
    registrationMode: "REVIEW_REQUIRED",
    votingMode: "FREE_AND_PAID",
    resultsVisibility: "RANK_ONLY",
    timezone: "Africa/Lagos",
    currency: "NGN",
    locale: "en",
    registrationStartAt: "2026-04-01T10:00:00.000Z",
    registrationEndAt: "2026-05-10T22:00:00.000Z",
    votingStartAt: "2026-04-15T10:00:00.000Z",
    votingEndAt: "2026-05-30T22:00:00.000Z",
    judgingStartAt: "2026-05-31T10:00:00.000Z",
    judgingEndAt: "2026-06-02T22:00:00.000Z",
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
    rulesText: "Public supporters can vote with free or wallet-backed paid votes.",
    allowLeaderboard: true,
    requireVoterAccount: false,
    requireFreeVoteVerification: true,
    allowPublicProfiles: true,
    showExactVoteCount: true,
    showRankOnly: false,
    allowContestantSharing: true,
    enablePaidVoting: true,
    enableJudgeScoring: true,
    categories,
  };

  const registrationCompetition = {
    ...competition,
    id: "cmp_register",
    title: "Emerging Talent Spotlight",
    slug: "emerging-talent-spotlight",
    status: "REGISTRATION_OPEN",
    registrationMode: "OPEN_SELF_SERVICE",
    currency: "USD",
    timezone: "UTC",
    categories: [
      {
        ...categories[0],
        id: "cat_register",
        competitionId: "cmp_register",
        name: "Open spotlight",
        slug: "open-spotlight",
      },
    ],
  };

  const contestantApprovals = [
    {
      id: "approval_1",
      action: "APPROVED",
      notes: "Approved after profile review.",
      actionById: "usr_organizer",
      createdAt: now,
    },
  ];

  let contestants = [
    {
      id: "ct_1",
      competitionId: competition.id,
      competitionTitle: competition.title,
      competitionSlug: competition.slug,
      competitionBannerImageUrl: competition.bannerImageUrl,
      categoryId: categories[0].id,
      categoryName: categories[0].name,
      userId: "usr_contestant",
      fullName: "Zara Bello",
      displayName: "Zara Bello",
      slug: "zara-bello",
      email: "zara@votege.local",
      phone: "+2348000000000",
      gender: "FEMALE",
      dateOfBirth: "2001-08-12T00:00:00.000Z",
      bio: "A poised contestant with a strong referral-ready profile.",
      profileImageUrl: portraitImage,
      coverImageUrl: bannerImage,
      introVideoUrl: null,
      schoolName: "Votege University",
      churchName: null,
      departmentName: "Media Arts",
      location: "Lagos",
      socialDisplayText: "@zarabello",
      contestantNumber: "VG-001",
      shareCode: "ZARABELLO2026",
      status: "APPROVED",
      approvalReason: "Ready for public voting.",
      disqualifiedReason: null as string | null,
      withdrawnReason: null as string | null,
      approvedAt: now,
      approvedById: "usr_organizer",
      rejectedAt: null as string | null,
      rejectedById: null as string | null,
      totalVotesCached: 1540,
      totalFreeVotesCached: 640,
      totalPaidVotesCached: 900,
      totalJudgeScoreCached: "82.50",
      finalScoreCached: "81.20",
      rankCached: 1,
      profileViews: 420,
      shareClicks: 188,
      shareConversions: 44,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "ct_2",
      competitionId: competition.id,
      competitionTitle: competition.title,
      competitionSlug: competition.slug,
      competitionBannerImageUrl: competition.bannerImageUrl,
      categoryId: categories[0].id,
      categoryName: categories[0].name,
      userId: "usr_runner",
      fullName: "Daniel Okoro",
      displayName: "Daniel Okoro",
      slug: "daniel-okoro",
      email: "daniel@votege.local",
      phone: "+2348111111111",
      gender: "MALE",
      dateOfBirth: "2000-03-03T00:00:00.000Z",
      bio: "Strong crowd puller with an active voter base.",
      profileImageUrl: portraitImage,
      coverImageUrl: bannerImage,
      introVideoUrl: null,
      schoolName: "Votege University",
      churchName: null,
      departmentName: "Business Admin",
      location: "Abuja",
      socialDisplayText: "@danielokoro",
      contestantNumber: "VG-002",
      shareCode: "DANIELOKORO2026",
      status: "APPROVED",
      approvalReason: "Ready for public voting.",
      disqualifiedReason: null as string | null,
      withdrawnReason: null as string | null,
      approvedAt: now,
      approvedById: "usr_organizer",
      rejectedAt: null as string | null,
      rejectedById: null as string | null,
      totalVotesCached: 1210,
      totalFreeVotesCached: 500,
      totalPaidVotesCached: 710,
      totalJudgeScoreCached: "79.40",
      finalScoreCached: "78.10",
      rankCached: 2,
      profileViews: 280,
      shareClicks: 120,
      shareConversions: 28,
      createdAt: now,
      updatedAt: now,
    },
  ];

  let registrationDetails = [
    {
      id: "reg_approved",
      competitionId: competition.id,
      competitionTitle: competition.title,
      competitionSlug: competition.slug,
      competitionBannerImageUrl: competition.bannerImageUrl,
      categoryId: categories[0].id,
      categoryName: categories[0].name,
      contestantId: "ct_1",
      submittedByUserId: "usr_contestant",
      status: "APPROVED",
      fullName: "Zara Bello",
      displayName: "Zara Bello",
      email: "zara@votege.local",
      phone: "+2348000000000",
      bio: "A poised contestant with a strong referral-ready profile.",
      gender: "FEMALE",
      dateOfBirth: "2001-08-12T00:00:00.000Z",
      profileImageUrl: portraitImage,
      coverImageUrl: null,
      introVideoUrl: null,
      schoolName: "Votege University",
      churchName: null,
      departmentName: "Media Arts",
      location: "Lagos",
      socialDisplayText: "@zarabello",
      slug: "zara-bello",
      contestantNumber: "VG-001",
      shareCode: "ZARABELLO2026",
      notes: "Looks strong for launch.",
      startedAt: "2026-04-10T09:00:00.000Z",
      submittedAt: "2026-04-12T09:00:00.000Z",
      reviewedAt: "2026-04-13T09:00:00.000Z",
      reviewedById: "usr_organizer",
      payloadJson: {},
      media: [
        {
          id: "media_1",
          contestantId: "ct_1",
          type: "IMAGE",
          url: portraitImage,
          thumbnailUrl: portraitImage,
          title: "Headshot",
          caption: null,
          sortOrder: 0,
          isPrimary: true,
          createdAt: now,
          mediaAssetId: "asset_1",
          assetId: "asset_1",
        },
      ],
      socialLinks: [
        {
          platform: "INSTAGRAM",
          url: "https://instagram.com/zarabello",
          handle: "@zarabello",
          createdAt: now,
        },
      ],
      canEdit: false,
      canReview: false,
    },
  ];

  const votePackages = [
    {
      id: "pkg_best",
      competitionId: competition.id,
      categoryId: categories[0].id,
      name: "Supporter wave",
      description: "A broad package for strong momentum.",
      votes: 50,
      price: "10000.00",
      currency: "NGN",
      bonusVotes: 10,
      isActive: true,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "pkg_starter",
      competitionId: competition.id,
      categoryId: categories[0].id,
      name: "Starter burst",
      description: "Quick support for first-time voters.",
      votes: 10,
      price: "2500.00",
      currency: "NGN",
      bonusVotes: 0,
      isActive: true,
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const voteRules = [
    {
      id: "vr_1",
      competitionId: competition.id,
      name: "Primary vote rule",
      description: "Default vote controls for the main category.",
      appliesToCategoryId: categories[0].id,
      freeVotesPerUser: 1,
      freeVotesPerContestant: 1,
      freeVotesPerCategory: 1,
      paidVotesAllowed: true,
      maxVotesPerUser: 200,
      maxVotesPerDay: 50,
      requiresVerification: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const competitionSettings = {
    id: "set_1",
    competitionId: competition.id,
    freeVotesPerCompetition: 1,
    freeVotesPerCategory: 1,
    freeVotesPerContestant: 1,
    allowRepeatPaidVoting: true,
    minPaidVotesPerPurchase: 1,
    maxPaidVotesPerPurchase: 250,
    allowAnonymousPaidVotes: false,
    allowAnonymousFreeVotes: false,
    blockVPN: false,
    blockDisposableEmail: true,
    requireCaptcha: true,
    velocityLimitPerMinute: 10,
    velocityLimitPerHour: 50,
    ipVoteThresholdPerDay: 100,
    deviceVoteThresholdPerDay: 50,
    leaderboardRefreshSeconds: 30,
    finalResultLockEnabled: true,
    autoPublishWinners: false,
    requireContestantApproval: true,
    createdAt: now,
    updatedAt: now,
  };

  const faqs = [
    {
      id: "faq_1",
      competitionId: competition.id,
      question: "How many free votes can I cast?",
      answer: "One free verified vote per supporter for this competition.",
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const announcements = [
    {
      id: "ann_1",
      competitionId: competition.id,
      title: "Voting is live",
      body: "Public voting is open and the leaderboard is now active.",
      isPublished: true,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    },
  ];

  let moderationActions = [
    {
      id: "mod_1",
      competitionId: competition.id,
      contestantId: "ct_1",
      performedById: "usr_moderator",
      action: "contestant.approved",
      reason: "Approved for public visibility.",
      details: { source: "seed" },
      createdAt: now,
    },
  ];

  let fraudFlags = [
    {
      id: "flag_1",
      competitionId: competition.id,
      voteId: "vote_1",
      userId: "usr_voter" as string | null,
      contestantId: "ct_1",
      deviceFingerprintId: "device_1" as string | null,
      createdById: "usr_system",
      type: "SUSPICIOUS_VELOCITY",
      severity: "MEDIUM",
      reviewStatus: "OPEN",
      title: "High vote velocity",
      description: "Rapid vote concentration from one device cluster.",
      evidence: { rate: 14 } as Record<string, unknown> | null,
      score: "64.00" as string | null,
      createdAt: now,
      reviewedAt: null as string | null,
      resolvedAt: null as string | null,
    },
  ];

  let managedVotes = [
    {
      id: "vote_1",
      competitionId: competition.id,
      categoryId: categories[0].id,
      contestantId: "ct_1",
      contestantName: "Zara Bello",
      userId: "usr_voter",
      voteSessionId: "vs_1",
      type: "PAID",
      status: "VALID",
      quantity: 5,
      verificationMethod: "EMAIL_OTP",
      paymentTransactionId: "pay_1",
      voteBundlePurchaseId: "bundle_1",
      sourceShareLinkId: "share_1",
      voterEmail: "supporter@votege.local",
      voterPhone: null,
      ipAddress: "127.0.0.1",
      userAgent: "Playwright",
      country: "NG",
      region: "Lagos",
      city: "Lagos",
      notes: null,
      createdAt: now,
      validatedAt: now,
      reversedAt: null as string | null,
      reversedReason: null as string | null,
    },
  ];

  const transactions = [
    {
      id: "pay_1",
      userId: "usr_voter",
      competitionId: competition.id,
      provider: "PAYSTACK",
      purpose: "VOTE_PURCHASE",
      status: "PAID",
      amount: "10000.00",
      currency: "NGN",
      providerReference: "paystack_ref_1",
      externalReference: "ext_1",
      checkoutUrl: "https://payments.votege.local/session",
      buyerEmail: "supporter@votege.local",
      buyerPhone: null,
      buyerName: "Supporter Example",
      votePackageId: "pkg_best",
      contestantId: "ct_1",
      quantity: 1,
      fulfilled: true,
      paidAt: now,
      failedAt: null,
      refundedAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const auditLogs = [
    {
      id: "audit_1",
      competitionId: competition.id,
      actorType: "USER",
      actorUserId: "usr_organizer",
      entityType: "COMPETITION",
      entityId: competition.id,
      action: "competition.updated",
      beforeData: { title: "Campus Face Showcase" },
      afterData: { title: competition.title },
      ipAddress: "127.0.0.1",
      userAgent: "Playwright",
      createdAt: now,
    },
    {
      id: "audit_2",
      competitionId: competition.id,
      actorType: "SYSTEM",
      actorUserId: null,
      entityType: "LEADERBOARD",
      entityId: competition.id,
      action: "leaderboard.recomputed",
      beforeData: null,
      afterData: { queued: true },
      ipAddress: null,
      userAgent: "worker",
      createdAt: now,
    },
  ];

  const overview = {
    competitionId: competition.id,
    title: competition.title,
    status: competition.status,
    visibility: competition.visibility,
    contestants: {
      total: contestants.length,
      approved: contestants.filter((item) => item.status === "APPROVED").length,
      pendingReview: 1,
      rejected: 0,
      disqualified: contestants.filter((item) => item.status === "DISQUALIFIED").length,
    },
    registrations: {
      started: registrationDetails.filter((item) => item.status === "STARTED").length,
      submitted: registrationDetails.filter((item) => item.status === "SUBMITTED").length,
      underReview: registrationDetails.filter((item) => item.status === "UNDER_REVIEW").length,
      approved: registrationDetails.filter((item) => item.status === "APPROVED").length,
      rejected: registrationDetails.filter((item) => item.status === "REJECTED").length,
      cancelled: registrationDetails.filter((item) => item.status === "CANCELLED").length,
    },
    votes: {
      total: 1750,
      free: 690,
      paid: 1060,
      flagged: 12,
      reversed: 4,
      sessions: 310,
    },
    payments: {
      paidTransactions: 18,
      refundedTransactions: 1,
      chargebackTransactions: 0,
      grossRevenue: "350000.00",
      refundedRevenue: "10000.00",
      netRevenue: "340000.00",
    },
    judging: {
      assignments: 3,
      submittedScorecards: 4,
      lockedScorecards: 2,
    },
    sharing: {
      links: 8,
      clicks: 420,
      referralConversions: 78,
    },
  };

  const leaderboard = {
    competitionId: competition.id,
    categories: [
      {
        categoryId: categories[0].id,
        categoryName: categories[0].name,
        entries: contestants.map((contestant, index) => ({
          contestantId: contestant.id,
          contestantName: contestant.displayName,
          categoryId: contestant.categoryId,
          profileImageUrl: contestant.profileImageUrl,
          rank: index + 1,
          totalVotes: contestant.totalVotesCached,
          freeVotes: contestant.totalFreeVotesCached,
          paidVotes: contestant.totalPaidVotesCached,
          judgeScore: contestant.totalJudgeScoreCached,
          finalScore: contestant.finalScoreCached,
        })),
      },
    ],
  };

  const wallets = {
    items: [
      {
        id: "wallet_1",
        userId: sessionUser.id,
        competitionId: competition.id,
        balance: 32,
        lifetimePurchased: 42,
        lifetimeUsed: 10,
        createdAt: now,
        updatedAt: now,
      },
    ],
    count: 1,
  };

  const walletTransactions = {
    items: [
      {
        id: "wallet_tx_1",
        walletId: "wallet_1",
        userId: sessionUser.id,
        paymentTransactionId: "pay_1",
        voteId: null,
        direction: "CREDIT",
        quantity: 32,
        balanceBefore: 0,
        balanceAfter: 32,
        reason: "Wallet funded after vote package purchase",
        createdAt: now,
      },
      {
        id: "wallet_tx_2",
        walletId: "wallet_1",
        userId: sessionUser.id,
        paymentTransactionId: null,
        voteId: "vote_1",
        direction: "DEBIT",
        quantity: 5,
        balanceBefore: 32,
        balanceAfter: 27,
        reason: "Paid vote cast",
        createdAt: now,
      },
    ],
    count: 2,
    skip: 0,
    take: 2,
  };

  let authSessions = {
    currentSessionId: "sess_1",
    sessions: [
      {
        id: "sess_1",
        familyId: "fam_1",
        isCurrent: true,
        ipAddress: "127.0.0.1",
        userAgent: "Playwright Chromium",
        expiresAt: "2026-05-23T18:00:00.000Z",
        lastUsedAt: now,
        revokedAt: null as string | null,
        revokedReason: null as string | null,
        createdAt: now,
      },
      {
        id: "sess_2",
        familyId: "fam_1",
        isCurrent: false,
        ipAddress: "10.0.0.15",
        userAgent: "Votege Mobile Preview",
        expiresAt: "2026-05-20T18:00:00.000Z",
        lastUsedAt: "2026-04-22T18:00:00.000Z",
        revokedAt: null as string | null,
        revokedReason: null as string | null,
        createdAt: "2026-04-20T18:00:00.000Z",
      },
    ],
  };

  let organizations = [
    {
      id: "org_1",
      name: "Votege Campus Network",
      slug: "votege-campus-network",
      description: "Primary organization managing flagship campus competitions.",
      ownerUserId: "usr_organizer",
      isActive: true,
      membersCount: 4,
      competitionsCount: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "org_2",
      name: "Votege Regional Labs",
      slug: "votege-regional-labs",
      description: "Regional pilot organization for new competition formats.",
      ownerUserId: "usr_support",
      isActive: true,
      membersCount: 2,
      competitionsCount: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  let organizationMembers = [
    {
      id: "org_mem_1",
      organizationId: "org_1",
      userId: "usr_organizer",
      role: "ORGANIZER",
      title: "Program Lead",
      isActive: true,
      isOwner: true,
      firstName: "Amaka",
      lastName: "Organiser",
      fullName: "Amaka Organiser",
      username: "amaka-organiser",
      email: "owner@votege.local",
      invitedAt: now,
      joinedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "org_mem_2",
      organizationId: "org_1",
      userId: "usr_staff",
      role: "ORGANIZER_STAFF",
      title: "Audience Ops",
      isActive: true,
      isOwner: false,
      firstName: "Tomi",
      lastName: "Staff",
      fullName: "Tomi Staff",
      username: "tomi-staff",
      email: "staff@votege.local",
      invitedAt: now,
      joinedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "org_mem_3",
      organizationId: "org_2",
      userId: "usr_support",
      role: "SUPPORT",
      title: "Regional Support",
      isActive: true,
      isOwner: false,
      firstName: "Lina",
      lastName: "Support",
      fullName: "Lina Support",
      username: "lina-support",
      email: "support@votege.local",
      invitedAt: now,
      joinedAt: now,
      createdAt: now,
      updatedAt: now,
    },
  ];

  let myAssets = [
    {
      id: "asset_1",
      ownerUserId: sessionUser.id,
      competitionId: competition.id,
      contestantId: "ct_1",
      provider: "CLOUDINARY",
      type: "IMAGE",
      status: "READY",
      originalFilename: "zara-headshot.jpg",
      mimeType: "image/jpeg",
      byteSize: 348120,
      width: 1200,
      height: 1600,
      durationSeconds: null,
      storageKey: "votege/assets/zara-headshot.jpg",
      bucket: "votege-demo",
      version: "v1",
      secureUrl: portraitImage,
      publicUrl: portraitImage,
      thumbnailUrl: portraitImage,
      etag: "etag_1",
      metadata: { purpose: "contestant-headshot" },
      uploadedAt: now,
      completedAt: now,
      deletedAt: null as string | null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "asset_2",
      ownerUserId: sessionUser.id,
      competitionId: competition.id,
      contestantId: null,
      provider: "S3",
      type: "IMAGE",
      status: "READY",
      originalFilename: "campaign-poster.png",
      mimeType: "image/png",
      byteSize: 512640,
      width: 1600,
      height: 900,
      durationSeconds: null,
      storageKey: "votege/assets/campaign-poster.png",
      bucket: "votege-demo",
      version: "v3",
      secureUrl: bannerImage,
      publicUrl: bannerImage,
      thumbnailUrl: bannerImage,
      etag: "etag_2",
      metadata: { purpose: "campaign-poster" },
      uploadedAt: now,
      completedAt: now,
      deletedAt: null as string | null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const judgingCriteria = [
    {
      id: "criterion_1",
      competitionId: competition.id,
      categoryId: categories[0].id,
      name: "Stage presence",
      description: "How confidently the contestant owns the moment.",
      maxScore: "50.00",
      weight: "0.50",
      sortOrder: 0,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "criterion_2",
      competitionId: competition.id,
      categoryId: categories[0].id,
      name: "Audience connection",
      description: "Energy, clarity, and crowd pull.",
      maxScore: "50.00",
      weight: "0.50",
      sortOrder: 1,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const judgingAssignments = [
    {
      id: "assign_1",
      competitionId: competition.id,
      categoryId: categories[0].id,
      judgeUserId: sessionUser.id,
      judgeName: sessionUser.fullName,
      judgeEmail: sessionUser.email,
      categoryName: categories[0].name,
      isActive: true,
      assignedAt: now,
      createdAt: now,
    },
  ];

  let judgeScoreCards = [
    {
      id: "score_1",
      competitionId: competition.id,
      categoryId: categories[0].id,
      contestantId: "ct_1",
      contestantName: "Zara Bello",
      judgeAssignmentId: "assign_1",
      judgeUserId: sessionUser.id,
      totalRawScore: "82.00",
      normalizedScore: "82.00",
      weightedScore: "41.00",
      comments: "Strong stage presence and clear audience command.",
      status: "SUBMITTED",
      submittedAt: now,
      lockedAt: null,
      createdAt: now,
      updatedAt: now,
      items: [
        {
          id: "score_item_1",
          criterionId: "criterion_1",
          criterionName: "Stage presence",
          criterionMaxScore: "50.00",
          criterionWeight: "0.50",
          rawScore: "42.00",
          weightedScore: "21.00",
          comment: "Confident performance.",
        },
        {
          id: "score_item_2",
          criterionId: "criterion_2",
          criterionName: "Audience connection",
          criterionMaxScore: "50.00",
          criterionWeight: "0.50",
          rawScore: "40.00",
          weightedScore: "20.00",
          comment: "Great crowd energy.",
        },
      ],
    },
    {
      id: "score_2",
      competitionId: competition.id,
      categoryId: categories[0].id,
      contestantId: "ct_2",
      contestantName: "Daniel Okoro",
      judgeAssignmentId: "assign_1",
      judgeUserId: sessionUser.id,
      totalRawScore: "76.00",
      normalizedScore: "76.00",
      weightedScore: "38.00",
      comments: "Balanced performer with room to sharpen delivery.",
      status: "LOCKED",
      submittedAt: now,
      lockedAt: now,
      createdAt: now,
      updatedAt: now,
      items: [
        {
          id: "score_item_3",
          criterionId: "criterion_1",
          criterionName: "Stage presence",
          criterionMaxScore: "50.00",
          criterionWeight: "0.50",
          rawScore: "38.00",
          weightedScore: "19.00",
          comment: "Solid confidence.",
        },
        {
          id: "score_item_4",
          criterionId: "criterion_2",
          criterionName: "Audience connection",
          criterionMaxScore: "50.00",
          criterionWeight: "0.50",
          rawScore: "38.00",
          weightedScore: "19.00",
          comment: "Good rapport.",
        },
      ],
    },
  ];

  let personalNotifications = [
    {
      id: "notif_1",
      userId: sessionUser.id,
      competitionId: competition.id,
      channel: "IN_APP",
      status: "SENT",
      subject: "Welcome to Votege",
      title: "Your dashboard is ready",
      body: "Use the workspace to manage competitions, media, and contestant operations.",
      payload: null,
      recipientEmail: sessionUser.email,
      recipientPhone: null,
      sentAt: now,
      failedAt: null,
      readAt: null,
      cancelledAt: null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "notif_2",
      userId: sessionUser.id,
      competitionId: competition.id,
      channel: "EMAIL",
      status: "SENT",
      subject: "Competition update",
      title: "Voting window refreshed",
      body: "The selected competition has a new closing reminder queued for supporters.",
      payload: null,
      recipientEmail: sessionUser.email,
      recipientPhone: null,
      sentAt: now,
      failedAt: null,
      readAt: now,
      cancelledAt: null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  let notificationPreferences = [
    { channel: "EMAIL", enabled: true },
    { channel: "SMS", enabled: false },
    { channel: "PUSH", enabled: true },
    { channel: "IN_APP", enabled: true },
    { channel: "WEBHOOK", enabled: false },
  ];

  let competitionNotifications = [
    {
      id: "notif_queue_1",
      userId: null,
      competitionId: competition.id,
      channel: "EMAIL",
      status: "QUEUED",
      subject: "Voting is live" as string | null,
      title: "Voting is live",
      body: "Public voting is live and support packages are available.",
      payload: null,
      recipientEmail: "supporter@votege.local" as string | null,
      recipientPhone: null as string | null,
      sentAt: null,
      failedAt: null,
      readAt: null,
      cancelledAt: null as string | null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "notif_fail_1",
      userId: null,
      competitionId: competition.id,
      channel: "SMS",
      status: "FAILED",
      subject: "Reminder" as string | null,
      title: "Reminder",
      body: "Voting closes soon.",
      payload: null,
      recipientEmail: null as string | null,
      recipientPhone: "+2348000000000" as string | null,
      sentAt: null,
      failedAt: now,
      readAt: null,
      cancelledAt: null as string | null,
      errorMessage: "Carrier unavailable",
      createdAt: now,
      updatedAt: now,
    },
  ];

  let supportTickets = [
    {
      id: "ticket_1",
      competitionId: competition.id as string | null,
      requesterId: sessionUser.id,
      assigneeId: "usr_support",
      subject: "Voting receipt missing",
      body: "I completed checkout but the wallet balance did not refresh immediately.",
      status: "OPEN",
      priority: "HIGH",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "ticket_2",
      competitionId: competition.id as string | null,
      requesterId: "usr_voter",
      assigneeId: null,
      subject: "Contestant image not loading",
      body: "The contestant profile image is blank on mobile view.",
      status: "IN_PROGRESS",
      priority: "NORMAL",
      createdAt: now,
      updatedAt: now,
    },
  ];

  let adminUsers = [
    {
      ...sessionUser,
      username: "votege-admin",
      role: "SITE_ADMIN",
      failedLoginCount: 0,
      lastLoginAt: now,
      suspendedAt: null,
      disabledAt: null,
      updatedAt: now,
    },
    {
      id: "usr_support",
      firstName: "Lina",
      lastName: "Support",
      fullName: "Lina Support",
      username: "lina-support",
      email: "support@votege.local",
      phone: null,
      role: "SUPPORT",
      status: "ACTIVE",
      emailVerified: true,
      phoneVerified: false,
      lastLoginAt: now,
      failedLoginCount: 0,
      suspendedAt: null,
      disabledAt: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "usr_judge",
      firstName: "Bola",
      lastName: "Judge",
      fullName: "Bola Judge",
      username: "bola-judge",
      email: "judge@votege.local",
      phone: null,
      role: "JUDGE",
      status: "SUSPENDED",
      emailVerified: true,
      phoneVerified: false,
      lastLoginAt: "2026-04-20T18:00:00.000Z",
      failedLoginCount: 1,
      suspendedAt: now,
      disabledAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  await page.route(API_BASE_PATTERN, async (route) => {
    const request = route.request();
    const method = request.method();

    if (method === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: CORS_HEADERS,
      });
      return;
    }

    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api\/v1/, "");

    if (path === "/auth/me") {
      await fulfillJson(route, sessionUser);
      return;
    }

    if (path === "/auth/permissions") {
      await fulfillJson(route, {
        role: sessionUser.role,
        permissions,
      });
      return;
    }

    if (path === "/auth/refresh") {
      await fulfillJson(route, {
        user: sessionUser,
        sessionId: "sess_1",
        session: {
          id: "sess_1",
          familyId: "fam_1",
          isCurrent: true,
          ipAddress: "127.0.0.1",
          userAgent: "Playwright",
          expiresAt: "2026-05-23T18:00:00.000Z",
          lastUsedAt: now,
          revokedAt: null,
          revokedReason: null,
          createdAt: now,
        },
        accessTokenTtl: "15m",
        refreshTokenTtl: "30d",
        emailVerificationRequired: false,
      });
      return;
    }

    if (path === "/auth/sessions") {
      await fulfillJson(route, authSessions);
      return;
    }

    if (path === "/auth/email/request-verification-otp") {
      await fulfillJson(route, {
        accepted: true,
        purpose: "EMAIL_VERIFICATION",
        deliveryChannel: "EMAIL",
        ttlMinutes: 10,
      });
      return;
    }

    if (path === "/auth/email/verify-otp") {
      await fulfillJson(route, {
        emailVerified: true,
        verifiedAt: now,
      });
      return;
    }

    if (path === "/auth/password/change") {
      await fulfillJson(route, {
        passwordReset: true,
        sessionsRevoked: 0,
      });
      return;
    }

    if (path === "/auth/sessions/revoke-others") {
      authSessions = {
        ...authSessions,
        sessions: authSessions.sessions.filter((session) => session.isCurrent),
      };
      await fulfillJson(route, {
        revoked: true,
        count: 1,
      });
      return;
    }

    const revokeSessionMatch = path.match(/^\/auth\/sessions\/([^/]+)\/revoke$/);
    if (revokeSessionMatch) {
      authSessions = {
        ...authSessions,
        sessions: authSessions.sessions.map((session) =>
          session.id === revokeSessionMatch[1]
            ? {
                ...session,
                revokedAt: now,
                revokedReason: "Manual revoke",
              }
            : session,
        ),
      };
      await fulfillJson(route, {
        revoked: true,
        sessionId: revokeSessionMatch[1],
      });
      return;
    }

    if (path === `/realtime/competitions/${competition.id}/stream`) {
      await fulfillText(
        route,
        `event: leaderboard.updated\ndata: {"competitionId":"${competition.id}"}\n\n`,
        "text/event-stream",
      );
      return;
    }

    if (path === "/organizations") {
      if (method === "POST") {
        const payload = readJsonBody(request);
        const created = {
          id: `org_${organizations.length + 1}`,
          name: String(payload.name ?? "New organization"),
          slug: String(payload.slug ?? `organization-${organizations.length + 1}`),
          description: payload.description ? String(payload.description) : "",
          ownerUserId: sessionUser.id,
          isActive: true,
          membersCount: 1,
          competitionsCount: 0,
          createdAt: now,
          updatedAt: now,
          logoUrl: null,
          websiteUrl: payload.websiteUrl ? String(payload.websiteUrl) : null,
          supportEmail: payload.supportEmail ? String(payload.supportEmail) : null,
          supportPhone: null,
          createdById: sessionUser.id,
        };
        organizations = [created, ...organizations];
        organizationMembers = [
          {
            id: `org_mem_${organizationMembers.length + 1}`,
            organizationId: created.id,
            userId: sessionUser.id,
            role: "ORGANIZER",
            title: "Owner",
            isActive: true,
            isOwner: true,
            firstName: sessionUser.firstName,
            lastName: sessionUser.lastName,
            fullName: sessionUser.fullName,
            username: sessionUser.username,
            email: sessionUser.email,
            invitedAt: now,
            joinedAt: now,
            createdAt: now,
            updatedAt: now,
          },
          ...organizationMembers,
        ];
        await fulfillJson(route, created);
        return;
      }

      const search = url.searchParams.get("search");
      const items = organizations.filter(
        (organization) =>
          matchesSearch(organization.name, search) ||
          matchesSearch(organization.slug, search) ||
          matchesSearch(organization.description, search),
      );
      await fulfillJson(route, listResponse(items));
      return;
    }

    const organizationMembersMatch = path.match(/^\/organizations\/([^/]+)\/members$/);
    if (organizationMembersMatch) {
      const organizationId = organizationMembersMatch[1];
      if (method === "POST") {
        const payload = readJsonBody(request);
        const created = {
          id: `org_mem_${organizationMembers.length + 1}`,
          organizationId,
          userId: String(payload.userId ?? "usr_new"),
          role: String(payload.role ?? "ORGANIZER_STAFF"),
          title: payload.title ? String(payload.title) : "",
          isActive: true,
          isOwner: false,
          firstName: "New",
          lastName: "Member",
          fullName: "New Member",
          username: "new-member",
          email: `${String(payload.userId ?? "member")}@votege.local`,
          invitedAt: now,
          joinedAt: now,
          createdAt: now,
          updatedAt: now,
        };
        organizationMembers = [created, ...organizationMembers];
        organizations = organizations.map((organization) =>
          organization.id === organizationId
            ? {
                ...organization,
                membersCount: organization.membersCount + 1,
              }
            : organization,
        );
        await fulfillJson(route, created);
        return;
      }

      await fulfillJson(route, {
        items: organizationMembers.filter((member) => member.organizationId === organizationId),
        count: organizationMembers.filter((member) => member.organizationId === organizationId)
          .length,
      });
      return;
    }

    if (path === "/competitions/manage") {
      await fulfillJson(route, listResponse([competition]));
      return;
    }

    if (path === "/competitions") {
      await fulfillJson(route, listResponse([competition, registrationCompetition]));
      return;
    }

    if (path === `/competitions/${competition.id}`) {
      if (method === "PATCH") {
        const payload = readJsonBody(request);
        competition = {
          ...competition,
          ...payload,
          updatedAt: now,
        };
      }

      await fulfillJson(route, competition);
      return;
    }

    if (path === `/competitions/${registrationCompetition.id}`) {
      await fulfillJson(route, registrationCompetition);
      return;
    }

    if (path === `/competitions/${competition.id}/contestants`) {
      await fulfillJson(
        route,
        listResponse(contestants.filter((item) => item.status === "APPROVED")),
      );
      return;
    }

    if (path === `/competitions/${competition.id}/contestants/manage`) {
      await fulfillJson(route, listResponse(contestants));
      return;
    }

    if (path === `/contestants/${contestants[0].id}` || path === `/contestants/${contestants[1].id}`) {
      const contestant = contestants.find((item) => path.endsWith(item.id));
      await fulfillJson(route, {
        ...contestant,
        media: [
          {
            id: "media_1",
            contestantId: contestant?.id,
            type: "IMAGE",
            url: contestant?.profileImageUrl,
            thumbnailUrl: contestant?.profileImageUrl,
            title: "Primary portrait",
            caption: null,
            sortOrder: 0,
            isPrimary: true,
            createdAt: now,
          },
        ],
        socialLinks: [
          {
            id: "social_1",
            platform: "INSTAGRAM",
            url: "https://instagram.com/zarabello",
            handle: "@zarabello",
            createdAt: now,
          },
        ],
        approvals: contestantApprovals,
        registrationId: "reg_approved",
        registrationStatus: "APPROVED",
      });
      return;
    }

    if (path === `/contestants/${contestants[0].id}/approvals`) {
      await fulfillJson(route, {
        items: contestantApprovals,
        count: contestantApprovals.length,
      });
      return;
    }

    if (path === "/contestants/me/registrations") {
      await fulfillJson(route, listResponse(registrationDetails));
      return;
    }

    if (path === "/contestants/me/profiles") {
      await fulfillJson(
        route,
        listResponse(contestants.filter((item) => item.userId === "usr_contestant")),
      );
      return;
    }

    if (path === `/competitions/${competition.id}/registrations/manage`) {
      await fulfillJson(route, listResponse(registrationDetails));
      return;
    }

    const registrationGetMatch = path.match(
      /^\/competitions\/([^/]+)\/registrations\/([^/]+)$/,
    );
    if (registrationGetMatch && method === "GET") {
      const registration = registrationDetails.find(
        (item) =>
          item.competitionId === registrationGetMatch[1] &&
          item.id === registrationGetMatch[2],
      );
      await fulfillJson(route, registration ?? registrationDetails[0]);
      return;
    }

    const registrationCreateMatch = path.match(/^\/competitions\/([^/]+)\/registrations$/);
    if (registrationCreateMatch && method === "POST") {
      const payload = readJsonBody(request);
      const targetCompetitionId = registrationCreateMatch[1];
      const targetCompetition =
        targetCompetitionId === competition.id ? competition : registrationCompetition;
      const category = targetCompetition.categories[0];
      const created = {
        id: "reg_new",
        competitionId: targetCompetitionId,
        competitionTitle: targetCompetition.title,
        competitionSlug: targetCompetition.slug,
        competitionBannerImageUrl: targetCompetition.bannerImageUrl,
        categoryId: String(payload.categoryId ?? category.id),
        categoryName: category.name,
        contestantId: "",
        submittedByUserId: "usr_contestant",
        status: "STARTED",
        fullName: String(payload.fullName ?? sessionUser.fullName),
        displayName: String(payload.displayName ?? sessionUser.firstName),
        email: String(payload.email ?? sessionUser.email),
        phone: "",
        bio: "",
        gender: "",
        dateOfBirth: "",
        profileImageUrl: "",
        coverImageUrl: null,
        introVideoUrl: null,
        schoolName: "",
        churchName: null,
        departmentName: "",
        location: "",
        socialDisplayText: "",
        slug: "",
        contestantNumber: "",
        shareCode: "",
        notes: "",
        startedAt: now,
        submittedAt: "",
        reviewedAt: "",
        reviewedById: "",
        payloadJson: {},
        media: [],
        socialLinks: [],
        canEdit: true,
        canReview: false,
      };
      registrationDetails = [created, ...registrationDetails];
      await fulfillJson(route, created);
      return;
    }

    const registrationUpdateMatch = path.match(
      /^\/competitions\/([^/]+)\/registrations\/([^/]+)$/,
    );
    if (registrationUpdateMatch && method === "PATCH") {
      const payload = readJsonBody(request);
      registrationDetails = registrationDetails.map((item) =>
        item.id === registrationUpdateMatch[2]
          ? {
              ...item,
              ...payload,
            }
          : item,
      );
      await fulfillJson(
        route,
        registrationDetails.find((item) => item.id === registrationUpdateMatch[2]) ??
          registrationDetails[0],
      );
      return;
    }

    const registrationSubmitMatch = path.match(
      /^\/competitions\/([^/]+)\/registrations\/([^/]+)\/submit$/,
    );
    if (registrationSubmitMatch) {
      registrationDetails = registrationDetails.map((item) =>
        item.id === registrationSubmitMatch[2]
          ? {
              ...item,
              status: "SUBMITTED",
              submittedAt: now,
              canEdit: false,
            }
          : item,
      );
      await fulfillJson(
        route,
        registrationDetails.find((item) => item.id === registrationSubmitMatch[2]) ??
          registrationDetails[0],
      );
      return;
    }

    if (path === `/payments/wallets/me`) {
      await fulfillJson(route, wallets);
      return;
    }

    if (path === "/payments/wallets/me/transactions") {
      await fulfillJson(route, walletTransactions);
      return;
    }

    if (path === `/competitions/${competition.id}/vote-packages`) {
      await fulfillJson(route, listResponse(votePackages));
      return;
    }

    if (path === `/competitions/${competition.id}/vote-packages/manage`) {
      await fulfillJson(route, listResponse(votePackages));
      return;
    }

    if (path === "/payments/checkout") {
      await fulfillJson(route, {
        paymentTransactionId: "pay_new",
        provider: "PAYSTACK",
        status: "PENDING",
        checkoutUrl: "https://payments.votege.local/session/new",
        externalReference: "ext_new",
        providerReference: null,
        amount: "10000.00",
        currency: "NGN",
      });
      return;
    }

    if (path === `/votes/leaderboard/${competition.id}`) {
      await fulfillJson(route, leaderboard);
      return;
    }

    if (path === "/judging/assignments/me") {
      await fulfillJson(route, listResponse(judgingAssignments));
      return;
    }

    const judgingWorkbenchMatch = path.match(/^\/judging\/assignments\/([^/]+)$/);
    if (judgingWorkbenchMatch && method === "GET") {
      const assignment =
        judgingAssignments.find((item) => item.id === judgingWorkbenchMatch[1]) ??
        judgingAssignments[0];
      await fulfillJson(route, {
        assignment,
        criteria: judgingCriteria,
        contestants: contestants.map((contestant) => {
          const scoreCard = judgeScoreCards.find(
            (item) =>
              item.judgeAssignmentId === assignment.id &&
              item.contestantId === contestant.id,
          );
          return {
            contestantId: contestant.id,
            contestantName: contestant.displayName,
            categoryId: contestant.categoryId,
            categoryName: contestant.categoryName,
            scoreCardId: scoreCard?.id ?? null,
            scoreStatus: scoreCard?.status ?? null,
            weightedScore: scoreCard?.weightedScore ?? null,
            submittedAt: scoreCard?.submittedAt ?? null,
            lockedAt: scoreCard?.lockedAt ?? null,
          };
        }),
      });
      return;
    }

    const saveJudgingScoreCardMatch = path.match(
      /^\/judging\/assignments\/([^/]+)\/scorecards\/([^/]+)$/,
    );
    if (saveJudgingScoreCardMatch && method === "PUT") {
      const payload = readJsonBody(request);
      const existing =
        judgeScoreCards.find((item) => item.contestantId === saveJudgingScoreCardMatch[2]) ??
        judgeScoreCards[0];
      const updated = {
        ...existing,
        judgeAssignmentId: saveJudgingScoreCardMatch[1],
        contestantId: saveJudgingScoreCardMatch[2],
        comments: payload.comments ? String(payload.comments) : existing.comments,
        status: "DRAFT",
        updatedAt: now,
        items: Array.isArray(payload.items)
          ? (payload.items as Array<Record<string, unknown>>).map((item, index) => {
              const criterion =
                judgingCriteria.find((entry) => entry.id === String(item.criterionId)) ??
                judgingCriteria[index] ??
                judgingCriteria[0];
              return {
                id: `score_item_draft_${index + 1}`,
                criterionId: criterion.id,
                criterionName: criterion.name,
                criterionMaxScore: criterion.maxScore,
                criterionWeight: criterion.weight,
                rawScore: String(item.rawScore ?? "0"),
                weightedScore: String(item.rawScore ?? "0"),
                comment: item.comment ? String(item.comment) : "",
              };
            })
          : existing.items,
      };
      judgeScoreCards = [
        updated,
        ...judgeScoreCards.filter((item) => item.id !== updated.id),
      ];
      await fulfillJson(route, updated);
      return;
    }

    const submitJudgingScoreCardMatch = path.match(
      /^\/judging\/assignments\/([^/]+)\/scorecards\/([^/]+)\/submit$/,
    );
    if (submitJudgingScoreCardMatch) {
      const payload = readJsonBody(request);
      const existing =
        judgeScoreCards.find((item) => item.contestantId === submitJudgingScoreCardMatch[2]) ??
        judgeScoreCards[0];
      const updated = {
        ...existing,
        judgeAssignmentId: submitJudgingScoreCardMatch[1],
        contestantId: submitJudgingScoreCardMatch[2],
        comments: payload.comments ? String(payload.comments) : existing.comments,
        status: "SUBMITTED",
        submittedAt: now,
        updatedAt: now,
      };
      judgeScoreCards = [
        updated,
        ...judgeScoreCards.filter((item) => item.id !== updated.id),
      ];
      await fulfillJson(route, updated);
      return;
    }

    const judgingScoreCardMatch = path.match(/^\/judging\/scorecards\/([^/]+)$/);
    if (judgingScoreCardMatch) {
      await fulfillJson(
        route,
        judgeScoreCards.find((item) => item.id === judgingScoreCardMatch[1]) ??
          judgeScoreCards[0],
      );
      return;
    }

    const judgingCompetitionScoreCardsMatch = path.match(
      /^\/judging\/competitions\/([^/]+)\/scorecards$/,
    );
    if (judgingCompetitionScoreCardsMatch) {
      await fulfillJson(
        route,
        listResponse(
          judgeScoreCards.filter(
            (item) => item.competitionId === judgingCompetitionScoreCardsMatch[1],
          ),
        ),
      );
      return;
    }

    const judgingScoreCardActionMatch = path.match(
      /^\/judging\/competitions\/([^/]+)\/scorecards\/([^/]+)\/(lock|void)$/,
    );
    if (judgingScoreCardActionMatch) {
      const payload = readJsonBody(request);
      judgeScoreCards = judgeScoreCards.map((item) =>
        item.id === judgingScoreCardActionMatch[2]
          ? {
              ...item,
              status: judgingScoreCardActionMatch[3] === "lock" ? "LOCKED" : "VOIDED",
              lockedAt: judgingScoreCardActionMatch[3] === "lock" ? now : null,
              comments:
                judgingScoreCardActionMatch[3] === "void" && payload.reason
                  ? `${item.comments ?? ""} ${String(payload.reason)}`.trim()
                  : item.comments,
              updatedAt: now,
            }
          : item,
      );
      await fulfillJson(
        route,
        judgeScoreCards.find((item) => item.id === judgingScoreCardActionMatch[2]) ??
          judgeScoreCards[0],
      );
      return;
    }

    if (path === "/votes/free") {
      await fulfillJson(route, {
        voteId: "vote_new_free",
        competitionId: competition.id,
        categoryId: categories[0].id,
        contestantId: contestants[0].id,
        status: "VALID",
        quantity: 1,
        verificationRequired: false,
        walletBalanceAfter: null,
      });
      return;
    }

    if (path === "/votes/paid") {
      await fulfillJson(route, {
        voteId: "vote_new_paid",
        competitionId: competition.id,
        categoryId: categories[0].id,
        contestantId: contestants[0].id,
        status: "VALID",
        quantity: 5,
        verificationRequired: false,
        walletBalanceAfter: 27,
      });
      return;
    }

    if (path === `/votes/manage/competition/${competition.id}`) {
      await fulfillJson(route, listResponse(managedVotes));
      return;
    }

    if (path === `/votes/leaderboard/${competition.id}/recompute`) {
      await fulfillJson(route, {
        queued: true,
        jobId: "job_1",
        competitionId: competition.id,
      });
      return;
    }

    const voteActionMatch = path.match(/^\/votes\/([^/]+)\/(validate|flag|reverse)$/);
    if (voteActionMatch) {
      managedVotes = managedVotes.map((item) =>
        item.id === voteActionMatch[1]
          ? {
              ...item,
              status:
                voteActionMatch[2] === "validate"
                  ? "VALID"
                  : voteActionMatch[2] === "flag"
                    ? "FLAGGED"
                    : "REVERSED",
            }
          : item,
      );
      await fulfillJson(
        route,
        managedVotes.find((item) => item.id === voteActionMatch[1]) ?? managedVotes[0],
      );
      return;
    }

    if (path === `/competitions/${competition.id}/settings`) {
      await fulfillJson(route, competitionSettings);
      return;
    }

    if (path === `/competitions/${competition.id}/vote-rules`) {
      await fulfillJson(route, {
        items: voteRules,
        count: voteRules.length,
      });
      return;
    }

    if (path === `/competitions/${competition.id}/faqs`) {
      await fulfillJson(route, {
        items: faqs,
        count: faqs.length,
      });
      return;
    }

    if (path === `/competitions/${competition.id}/announcements`) {
      await fulfillJson(route, {
        items: announcements,
        count: announcements.length,
      });
      return;
    }

    if (path === `/insights/competitions/${competition.id}/overview`) {
      await fulfillJson(route, overview);
      return;
    }

    if (path === `/insights/competitions/${competition.id}/timeseries`) {
      await fulfillJson(route, {
        competitionId: competition.id,
        days: 30,
        items: [
          { date: "2026-04-17", votes: 110, paidVotes: 70, registrations: 6, shareClicks: 32, paidRevenue: "12000.00", refunds: "0.00" },
          { date: "2026-04-18", votes: 125, paidVotes: 80, registrations: 8, shareClicks: 40, paidRevenue: "15000.00", refunds: "0.00" },
          { date: "2026-04-19", votes: 132, paidVotes: 83, registrations: 7, shareClicks: 45, paidRevenue: "16000.00", refunds: "0.00" },
          { date: "2026-04-20", votes: 144, paidVotes: 94, registrations: 9, shareClicks: 52, paidRevenue: "18000.00", refunds: "0.00" },
          { date: "2026-04-21", votes: 158, paidVotes: 101, registrations: 10, shareClicks: 61, paidRevenue: "21000.00", refunds: "1000.00" },
          { date: "2026-04-22", votes: 172, paidVotes: 113, registrations: 11, shareClicks: 67, paidRevenue: "25000.00", refunds: "0.00" },
          { date: "2026-04-23", votes: 181, paidVotes: 118, registrations: 12, shareClicks: 72, paidRevenue: "27000.00", refunds: "0.00" },
        ],
      });
      return;
    }

    if (path === `/insights/competitions/${competition.id}/funnel`) {
      await fulfillJson(route, {
        competitionId: competition.id,
        registrationStarted: 80,
        registrationSubmitted: 42,
        registrationApproved: 24,
        contestantsApproved: 18,
        shareClicks: 420,
        referralConversions: 78,
        totalVotes: 1750,
        paidVoteQuantity: 1060,
        paidTransactions: 18,
      });
      return;
    }

    if (path === `/insights/competitions/${competition.id}/top-contestants`) {
      await fulfillJson(route, {
        items: contestants.map((item, index) => ({
          contestantId: item.id,
          displayName: item.displayName,
          categoryId: item.categoryId,
          categoryName: item.categoryName,
          profileImageUrl: item.profileImageUrl,
          rank: index + 1,
          totalVotes: item.totalVotesCached,
          paidVotes: item.totalPaidVotesCached,
          judgeScore: item.totalJudgeScoreCached,
          finalScore: item.finalScoreCached,
        })),
        count: contestants.length,
      });
      return;
    }

    if (path === `/payments/manage/competition/${competition.id}`) {
      await fulfillJson(route, listResponse(transactions));
      return;
    }

    if (path === "/notifications/me") {
      await fulfillJson(route, listResponse(personalNotifications));
      return;
    }

    if (path === "/notifications/me/preferences") {
      if (method === "PUT") {
        const payload = readJsonBody(request);
        if (Array.isArray(payload.items)) {
          notificationPreferences = payload.items.map((item) => ({
            channel: String((item as Record<string, unknown>).channel ?? "EMAIL"),
            enabled: Boolean((item as Record<string, unknown>).enabled),
          }));
        }
      }

      await fulfillJson(route, {
        items: notificationPreferences,
        count: notificationPreferences.length,
      });
      return;
    }

    if (path === `/notifications/manage/competition/${competition.id}`) {
      await fulfillJson(route, listResponse(competitionNotifications));
      return;
    }

    const notificationGetMatch = path.match(/^\/notifications\/([^/]+)$/);
    if (notificationGetMatch && method === "GET") {
      const notification =
        [...personalNotifications, ...competitionNotifications].find(
          (item) => item.id === notificationGetMatch[1],
        ) ?? personalNotifications[0];
      await fulfillJson(route, notification);
      return;
    }

    if (path === `/notifications/competitions/${competition.id}/broadcast`) {
      const payload = readJsonBody(request);
      const created = {
        id: `notif_queue_${competitionNotifications.length + 1}`,
        userId: null,
        competitionId: competition.id,
        channel: String(payload.channel ?? "EMAIL"),
        status: "QUEUED",
        subject: payload.subject ? String(payload.subject) : null,
        title: payload.title ? String(payload.title) : "New broadcast",
        body: String(payload.body ?? "Broadcast body"),
        payload: null,
        recipientEmail: null,
        recipientPhone: null,
        sentAt: null,
        failedAt: null,
        readAt: null,
        cancelledAt: null,
        errorMessage: null,
        createdAt: now,
        updatedAt: now,
      };
      competitionNotifications = [created, ...competitionNotifications];
      await fulfillJson(route, {
        competitionId: competition.id,
        channel: String(payload.channel ?? "EMAIL"),
        audience: String(payload.audience ?? "ALL_PARTICIPANTS"),
        createdCount: 12,
        queuedCount: 12,
        skippedCount: 0,
      });
      return;
    }

    const notificationReadMatch = path.match(/^\/notifications\/([^/]+)\/read$/);
    if (notificationReadMatch) {
      personalNotifications = personalNotifications.map((item) =>
        item.id === notificationReadMatch[1]
          ? {
              ...item,
              readAt: now,
              updatedAt: now,
            }
          : item,
      );
      await fulfillJson(
        route,
        personalNotifications.find((item) => item.id === notificationReadMatch[1]) ??
          personalNotifications[0],
      );
      return;
    }

    const notificationCancelMatch = path.match(/^\/notifications\/([^/]+)\/cancel$/);
    if (notificationCancelMatch) {
      competitionNotifications = competitionNotifications.map((item) =>
        item.id === notificationCancelMatch[1]
          ? {
              ...item,
              status: "CANCELLED",
              cancelledAt: now,
              updatedAt: now,
            }
          : item,
      );
      await fulfillJson(
        route,
        competitionNotifications.find((item) => item.id === notificationCancelMatch[1]) ??
          competitionNotifications[0],
      );
      return;
    }

    const notificationRetryMatch = path.match(/^\/notifications\/([^/]+)\/retry$/);
    if (notificationRetryMatch) {
      competitionNotifications = competitionNotifications.map((item) =>
        item.id === notificationRetryMatch[1]
          ? {
              ...item,
              status: "QUEUED",
              failedAt: null,
              errorMessage: null,
              updatedAt: now,
            }
          : item,
      );
      await fulfillJson(route, {
        queued: true,
        notificationId: notificationRetryMatch[1],
        jobId: "job_notification_retry_1",
      });
      return;
    }

    if (path === "/support/tickets" && method === "POST") {
      const payload = readJsonBody(request);
      const created = {
        id: `ticket_${supportTickets.length + 1}`,
        competitionId: payload.competitionId ? String(payload.competitionId) : null,
        requesterId: sessionUser.id,
        assigneeId: null,
        subject: String(payload.subject ?? "New ticket"),
        body: String(payload.body ?? ""),
        status: "OPEN",
        priority: String(payload.priority ?? "NORMAL"),
        createdAt: now,
        updatedAt: now,
      };
      supportTickets = [created, ...supportTickets];
      await fulfillJson(route, created);
      return;
    }

    if (path === "/support/tickets/me") {
      await fulfillJson(
        route,
        listResponse(supportTickets.filter((item) => item.requesterId === sessionUser.id)),
      );
      return;
    }

    if (path === "/support/tickets/manage") {
      await fulfillJson(route, listResponse(supportTickets));
      return;
    }

    const supportAssignMatch = path.match(/^\/support\/tickets\/([^/]+)\/assign$/);
    if (supportAssignMatch) {
      const payload = readJsonBody(request);
      supportTickets = supportTickets.map((item) =>
        item.id === supportAssignMatch[1]
          ? {
              ...item,
              assigneeId: payload.assigneeId ? String(payload.assigneeId) : null,
              updatedAt: now,
            }
          : item,
      );
      await fulfillJson(
        route,
        supportTickets.find((item) => item.id === supportAssignMatch[1]) ??
          supportTickets[0],
      );
      return;
    }

    const supportStatusMatch = path.match(/^\/support\/tickets\/([^/]+)\/status$/);
    if (supportStatusMatch) {
      const payload = readJsonBody(request);
      supportTickets = supportTickets.map((item) =>
        item.id === supportStatusMatch[1]
          ? {
              ...item,
              status: String(payload.status ?? item.status),
              priority: payload.priority ? String(payload.priority) : item.priority,
              updatedAt: now,
            }
          : item,
      );
      await fulfillJson(
        route,
        supportTickets.find((item) => item.id === supportStatusMatch[1]) ??
          supportTickets[0],
      );
      return;
    }

    const paymentRecoveryMatch = path.match(
      /^\/payments\/transactions\/([^/]+)\/(reconcile|refund|chargeback)$/,
    );
    if (paymentRecoveryMatch) {
      if (paymentRecoveryMatch[2] === "reconcile") {
        await fulfillJson(route, {
          paymentTransactionId: paymentRecoveryMatch[1],
          status: "PAID",
          queuedFulfillment: true,
        });
        return;
      }

      await fulfillJson(route, {
        paymentTransactionId: paymentRecoveryMatch[1],
        status: paymentRecoveryMatch[2] === "refund" ? "REFUNDED" : "CHARGEBACK",
        recoveredVoteQuantity: 5,
        unresolvedVoteQuantity: 0,
        walletBalanceAfter: 20,
        manualReviewRequired: false,
      });
      return;
    }

    if (path === `/fraud/competitions/${competition.id}/flags`) {
      await fulfillJson(route, listResponse(fraudFlags));
      return;
    }

    const fraudFlagReviewMatch = path.match(/^\/fraud\/flags\/([^/]+)\/review$/);
    if (fraudFlagReviewMatch) {
      const payload = readJsonBody(request);
      fraudFlags = fraudFlags.map((item) =>
        item.id === fraudFlagReviewMatch[1]
          ? {
              ...item,
              reviewStatus: String(payload.reviewStatus ?? item.reviewStatus),
              reviewedAt: now,
            }
          : item,
      );
      await fulfillJson(
        route,
        fraudFlags.find((item) => item.id === fraudFlagReviewMatch[1]) ?? fraudFlags[0],
      );
      return;
    }

    if (path === `/fraud/competitions/${competition.id}/flags` && method === "POST") {
      const payload = readJsonBody(request);
      const created = {
        id: "flag_new",
        competitionId: competition.id,
        voteId: String(payload.voteId ?? ""),
        userId: null,
        contestantId: String(payload.contestantId ?? ""),
        deviceFingerprintId: null,
        createdById: sessionUser.id,
        type: String(payload.type ?? "MANUAL_REVIEW"),
        severity: String(payload.severity ?? "MEDIUM"),
        reviewStatus: "OPEN",
        title: String(payload.title ?? "Manual review"),
        description: String(payload.description ?? ""),
        evidence: null,
        score: null,
        createdAt: now,
        reviewedAt: null,
        resolvedAt: null,
      };
      fraudFlags = [created, ...fraudFlags];
      await fulfillJson(route, created);
      return;
    }

    const analyzeVoteMatch = path.match(/^\/fraud\/competitions\/([^/]+)\/votes\/([^/]+)\/analyze$/);
    if (analyzeVoteMatch) {
      await fulfillJson(route, {
        queued: true,
        jobId: "job_fraud_1",
        voteId: analyzeVoteMatch[2],
      });
      return;
    }

    if (path === "/admin/audit-logs") {
      await fulfillJson(route, listResponse(auditLogs));
      return;
    }

    if (path === "/admin/users") {
      const search = url.searchParams.get("search");
      const role = url.searchParams.get("role");
      const status = url.searchParams.get("status");
      const items = adminUsers.filter(
        (user) =>
          (!role || user.role === role) &&
          (!status || user.status === status) &&
          (matchesSearch(user.fullName, search) ||
            matchesSearch(user.email, search) ||
            matchesSearch(user.username, search)),
      );
      await fulfillJson(route, listResponse(items));
      return;
    }

    const adminUserGetMatch = path.match(/^\/admin\/users\/([^/]+)$/);
    if (adminUserGetMatch && method === "GET") {
      await fulfillJson(
        route,
        adminUsers.find((item) => item.id === adminUserGetMatch[1]) ?? adminUsers[0],
      );
      return;
    }

    if (adminUserGetMatch && method === "PATCH") {
      const payload = readJsonBody(request);
      adminUsers = adminUsers.map((user) =>
        user.id === adminUserGetMatch[1]
          ? {
              ...user,
              role: payload.role ? String(payload.role) : user.role,
              status: payload.status ? String(payload.status) : user.status,
              updatedAt: now,
            }
          : user,
      );
      await fulfillJson(
        route,
        adminUsers.find((item) => item.id === adminUserGetMatch[1]) ?? adminUsers[0],
      );
      return;
    }

    if (path === `/admin/audit-logs/competition/${competition.id}`) {
      await fulfillJson(route, listResponse(auditLogs));
      return;
    }

    if (path === "/admin/audit-logs/export.csv") {
      await fulfillText(
        route,
        "createdAt,action,entityType,entityId\n2026-04-23T18:00:00.000Z,competition.updated,COMPETITION,cmp_live\n",
        "text/csv; charset=utf-8",
      );
      return;
    }

    if (path === "/moderation/actions") {
      await fulfillJson(route, listResponse(moderationActions));
      return;
    }

    if (path === "/media/assets/me") {
      await fulfillJson(
        route,
        listResponse(myAssets.filter((item) => item.status !== "DELETED")),
      );
      return;
    }

    const competitionMediaMatch = path.match(
      /^\/media\/assets\/manage\/competition\/([^/]+)$/,
    );
    if (competitionMediaMatch) {
      await fulfillJson(
        route,
        listResponse(
          myAssets.filter(
            (item) =>
              item.status !== "DELETED" &&
              item.competitionId === competitionMediaMatch[1],
          ),
        ),
      );
      return;
    }

    const mediaAccessLinkMatch = path.match(/^\/media\/assets\/([^/]+)\/access-link$/);
    if (mediaAccessLinkMatch) {
      const asset =
        myAssets.find((item) => item.id === mediaAccessLinkMatch[1]) ?? myAssets[0];
      await fulfillJson(route, {
        assetId: asset.id,
        accessUrl: asset.secureUrl ?? asset.publicUrl ?? portraitImage,
        expiresAt: "2026-04-23T18:30:00.000Z",
      });
      return;
    }

    const mediaDeleteMatch = path.match(/^\/media\/assets\/([^/]+)\/delete$/);
    if (mediaDeleteMatch) {
      myAssets = myAssets.map((item) =>
        item.id === mediaDeleteMatch[1]
          ? {
              ...item,
              status: "DELETED",
              deletedAt: now,
              updatedAt: now,
            }
          : item,
      );
      await fulfillJson(route, {
        assetId: mediaDeleteMatch[1],
        deleted: true,
        remoteDeleted: true,
        status: "DELETED",
      });
      return;
    }

    if (path === "/lifecycle/run-due") {
      await fulfillJson(route, {
        scanned: 3,
        changed: 1,
        items: [
          {
            competitionId: competition.id,
            title: competition.title,
            fromStatus: "SCHEDULED",
            toStatus: "VOTING_OPEN",
            reason: "Voting window reached",
            effectiveAt: now,
          },
        ],
      });
      return;
    }

    const moderationMatch = path.match(
      /^\/moderation\/contestants\/([^/]+)\/(disqualify|reinstate|archive)$/,
    );
    if (moderationMatch) {
      const action =
        moderationMatch[2] === "disqualify"
          ? "contestant.disqualified"
          : moderationMatch[2] === "reinstate"
            ? "contestant.reinstated"
            : "contestant.archived";
      const nextStatus =
        moderationMatch[2] === "disqualify"
          ? "DISQUALIFIED"
          : moderationMatch[2] === "reinstate"
            ? "APPROVED"
            : "ARCHIVED";

      contestants = contestants.map((item) =>
        item.id === moderationMatch[1]
          ? {
              ...item,
              status: nextStatus,
              disqualifiedReason:
                moderationMatch[2] === "disqualify" ? "Manual moderation" : null,
            }
          : item,
      );
      moderationActions = [
        {
          id: `mod_${moderationActions.length + 1}`,
          competitionId: competition.id,
          contestantId: moderationMatch[1],
          performedById: sessionUser.id,
          action,
          reason: String(readJsonBody(request).reason ?? "Manual moderation"),
          details: { source: "playwright" },
          createdAt: now,
        },
        ...moderationActions,
      ];
      await fulfillJson(route, moderationActions[0]);
      return;
    }

    await fulfillJson(route, {}, 404);
  });
}
