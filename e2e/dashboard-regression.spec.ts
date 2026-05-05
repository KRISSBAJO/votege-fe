import { expect, test } from "@playwright/test";

import { mockVotegeApi } from "./support/mock-votege-api";

test("public competition page shows live state, referral sharing, and package merchandising", async ({
  page,
}) => {
  await mockVotegeApi(page, {
    role: "VOTER",
    permissions: [],
    email: "supporter@votege.local",
    firstName: "Supporter",
    lastName: "Example",
  });

  await page.goto("/competitions/cmp_live?contestant=ct_1&share=ZARABELLO2026");

  await expect(page.getByTestId("public-competition-page")).toBeVisible();
  await expect(page.getByText("Live public experience")).toBeVisible();
  await expect(page.getByText("Campaign sharing")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy campaign link" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open campaign page" }).first()).toBeVisible();
  await expect(page.getByText("Featured package", { exact: true })).toBeVisible();
  await expect(page.getByText("Best value")).toBeVisible();
});

test("public results page shows winner boards and category standings", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "VOTER",
    permissions: [],
    email: "supporter@votege.local",
    firstName: "Supporter",
    lastName: "Example",
  });

  await page.goto("/competitions/cmp_live/results");

  await expect(
    page.getByRole("heading", { name: "Live result board and category standings" }),
  ).toBeVisible();
  await expect(page.getByText("Result freshness")).toBeVisible();
  await expect(page.getByText("Category result board")).toBeVisible();
  await expect(page.getByText("Open winner page").first()).toBeVisible();
});

test("contestant campaign page gives supporters a focused referral-ready journey", async ({
  page,
}) => {
  await mockVotegeApi(page, {
    role: "VOTER",
    permissions: [],
    email: "supporter@votege.local",
    firstName: "Supporter",
    lastName: "Example",
  });

  await page.goto("/competitions/cmp_live/contestants/ct_1?share=ZARABELLO2026");

  await expect(page.getByTestId("contestant-campaign-page")).toBeVisible();
  await expect(page.getByText("Contestant campaign")).toBeVisible();
  await expect(page.getByText("Support this campaign")).toBeVisible();
  await expect(page.getByText("Live race context")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open full competition" })).toBeVisible();
});

test("competition studio renders its main management surfaces", async ({ page }) => {
  await mockVotegeApi(page);

  await page.goto("/dashboard/competitions/cmp_live");

  await expect(page.getByTestId("competition-studio-page")).toBeVisible();
  await expect(page.getByText("Competition profile", { exact: true })).toBeVisible();
  await expect(page.getByText("Create and manage categories")).toBeVisible();
  await expect(page.getByText("Vote packages", { exact: true })).toBeVisible();
  await expect(page.getByText("Review self-service submissions")).toBeVisible();
  await expect(page.getByText("Announcement management")).toBeVisible();
});

test("dashboard overview keeps the workspace usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockVotegeApi(page);

  await page.goto("/dashboard");

  await expect(page.getByTestId("dashboard-overview-page")).toBeVisible();
  await expect(page.getByText("Workspace overview")).toBeVisible();
  await expect(page.getByRole("link", { name: "Overview" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Analytics", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "View public competitions" })).toBeVisible();
});

test("organizations workspace renders entities and member focus", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "ORGANIZER",
    permissions: [
      "ORGANIZATION_CREATE",
      "ORGANIZATION_READ",
      "ORGANIZATION_UPDATE",
      "ORGANIZATION_MEMBER_MANAGE",
    ],
  });

  await page.goto("/dashboard/organizations");

  await expect(page.getByTestId("organizations-dashboard-page")).toBeVisible();
  await expect(page.getByText("Organization workspace")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Votege Campus Network/i }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Members", exact: true }).click();
  await expect(page.getByText("Team access for the selected organization")).toBeVisible();
});

test("contestant workspace can start a new registration draft", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "CONTESTANT",
    permissions: [],
    email: "contestant@votege.local",
    firstName: "Zara",
    lastName: "Bello",
  });

  await page.goto("/dashboard/contestant");

  await expect(page.getByTestId("contestant-dashboard-page")).toBeVisible();
  await page.getByRole("button", { name: "Start draft" }).first().click();
  await expect(
    page.getByRole("status").getByText("Registration draft created."),
  ).toBeVisible();
});

test("judging workspace renders workbench and scoring review", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "JUDGE",
    permissions: ["JUDGE_ASSIGNMENT_READ_SELF", "JUDGE_SCORECARD_SUBMIT_SELF", "SCORING_MANAGE"],
    email: "judge@votege.local",
    firstName: "Bola",
    lastName: "Judge",
  });

  await page.goto("/dashboard/judging");

  await expect(page.getByTestId("judging-dashboard-page")).toBeVisible();
  await expect(page.getByText("Judging desk")).toBeVisible();
  await page.getByRole("button", { name: "Scoring review" }).click();
  await expect(page.getByText("Manage competition scorecards")).toBeVisible();
});

test("media workspace renders upload flow and asset library", async ({ page }) => {
  await mockVotegeApi(page, {
    permissions: ["MEDIA_UPLOAD", "MEDIA_MANAGE"],
  });

  await page.goto("/dashboard/media");

  await expect(page.getByTestId("media-dashboard-page")).toBeVisible();
  await expect(page.getByText("Media pipeline", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "My library" }).click();
  await expect(
    page.getByRole("heading", { name: "Uploaded media library" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "zara-headshot.jpg" })).toBeVisible();
});

test("moderation workspace can disqualify a contestant", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "MODERATOR",
    permissions: ["MODERATION_MANAGE"],
    email: "moderator@votege.local",
    firstName: "Mina",
    lastName: "Moderator",
  });

  page.on("dialog", (dialog) => dialog.accept());

  await page.goto("/dashboard/moderation");

  await expect(page.getByTestId("moderation-dashboard-page")).toBeVisible();
  await page.getByRole("button", { name: "Zara Bello" }).click();
  await page.getByRole("button", { name: "Actions" }).click();
  await page.getByRole("button", { name: "Disqualify" }).click();
  await expect(
    page.getByRole("status").getByText("Contestant disqualified."),
  ).toBeVisible();
});

test("analytics workspace renders live comparison storytelling", async ({ page }) => {
  await mockVotegeApi(page, {
    permissions: ["COMPETITION_READ", "COMPETITION_UPDATE", "AUDIT_LOG_READ", "PAYMENT_MANAGE"],
  });

  await page.goto("/dashboard/analytics");

  await expect(page.getByTestId("analytics-dashboard-page")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Track competition performance with a clearer live view." }),
  ).toBeVisible();
  await expect(page.getByText("Realtime insight feed")).toBeVisible();
  await expect(page.getByText(/Votes vs previous/i)).toBeVisible();
});

test("notifications workspace renders inbox and delivery queue", async ({ page }) => {
  await mockVotegeApi(page, {
    permissions: ["NOTIFICATION_READ_SELF", "NOTIFICATION_MANAGE"],
  });

  await page.goto("/dashboard/notifications");

  await expect(page.getByTestId("notifications-dashboard-page")).toBeVisible();
  await expect(page.getByText("Notifications center")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Personal notification stream" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Queue" }).click();
  await expect(
    page.getByRole("heading", { name: "Competition notifications" }),
  ).toBeVisible();
});

test("support workspace renders personal and managed queues", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "SUPPORT",
    permissions: ["SUPPORT_TICKET_CREATE", "SUPPORT_TICKET_READ_SELF", "SUPPORT_MANAGE"],
    email: "support@votege.local",
    firstName: "Lina",
    lastName: "Support",
  });

  await page.goto("/dashboard/support");

  await expect(page.getByTestId("support-dashboard-page")).toBeVisible();
  await expect(page.getByText("Support workspace")).toBeVisible();
  await page.getByRole("button", { name: "My tickets" }).click();
  await expect(page.getByText("My queue")).toBeVisible();
  await page.getByRole("button", { name: "Manage" }).click();
  await expect(page.getByText("Manageable queue")).toBeVisible();
});

test("audit workspace exposes filtered logs and export affordance", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "SITE_ADMIN",
    permissions: ["AUDIT_LOG_READ"],
  });

  await page.goto("/dashboard/audit");

  await expect(page.getByTestId("audit-dashboard-page")).toBeVisible();
  await expect(page.getByText("competition.updated", { exact: true }).first()).toBeVisible();
  const exportLink = page.getByRole("link", { name: "Export CSV" });
  await expect(exportLink).toHaveAttribute(
    "href",
    /admin\/audit-logs\/export\.csv/,
  );
});

test("admin workspace renders user controls and platform history", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "SITE_ADMIN",
    permissions: ["USER_READ_ANY", "AUDIT_LOG_READ", "PLATFORM_ADMIN"],
  });

  await page.goto("/dashboard/admin");

  await expect(page.getByTestId("admin-dashboard-page")).toBeVisible();
  await expect(page.getByText("Platform admin")).toBeVisible();
  await expect(page.getByText("Site-admin and support operations")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Votege Tester ACTIVE SITE ADMIN/i }),
  ).toBeVisible();
});

test("operations workspace can review a fraud flag", async ({ page }) => {
  await mockVotegeApi(page, {
    role: "SITE_ADMIN",
    permissions: ["FRAUD_REVIEW", "PAYMENT_MANAGE", "AUDIT_LOG_READ"],
  });

  await page.goto("/dashboard/operations");

  await expect(page.getByTestId("operations-dashboard-page")).toBeVisible();
  await page.getByRole("button", { name: "CONFIRMED" }).first().click();
  await expect(
    page.getByRole("status").getByText("Fraud flag review updated."),
  ).toBeVisible();
});
