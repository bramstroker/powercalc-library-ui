import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("links growth to coverage and GitHub activity and preserves the selected period and category", async ({
  page,
}) => {
  await page.goto("/statistics");
  await expect(page.locator('a[href*="review-"]')).toHaveCount(0);
  await page.getByRole("link", { name: /Project growth/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Project growth" })).toBeVisible();
  await page.getByRole("combobox", { name: "Period" }).click();
  await page.getByRole("option", { name: "2025", exact: true }).click();
  const card = page.getByRole("region", { name: "Available profiles" });
  await card.getByText("View data").click();
  await expect(card.getByRole("row")).toHaveCount(13);
  await expect(card.getByText("Jan 2025", { exact: true }).last()).toBeVisible();
  await page.getByRole("link", { name: "Library coverage" }).click();
  await expect(page).toHaveURL("/statistics/coverage?period=2025");
  await page.getByRole("button", { name: "Show trend for IKEA" }).click();
  await expect(page.getByRole("region", { name: "IKEA profiles" })).toBeVisible();
  await page.getByRole("combobox", { name: "Category" }).selectOption("library_brand_signify");
  await expect(page.getByRole("link", { name: /Browse Signify/ })).toHaveAttribute(
    "href",
    "/manufacturers/signify",
  );
  await expect(page).toHaveURL(/period=2025&category=library_brand_signify/);
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Period" })).toHaveText("2025");
  await expect(page.getByText("Signify profiles", { exact: false }).first()).toBeVisible();
  const by = page.getByRole("combobox", { name: "Group by" });
  await by.selectOption("device");
  await expect(page.getByRole("table", { name: "Profiles by device type" })).toBeVisible();
  await by.selectOption("strategy");
  await expect(page.getByRole("table", { name: "Profiles by calculation strategy" })).toBeVisible();
  await page.getByRole("link", { name: "Project growth" }).click();
  await expect(page).toHaveURL("/statistics/growth?period=2025");
  await page.getByRole("link", { name: "GitHub activity" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "GitHub activity" })).toBeVisible();
  const prs = page.getByRole("region", { name: "Pull requests" });
  await prs.getByText("View data").click();
  await expect(prs.getByRole("columnheader", { name: "Merged" })).toBeVisible();
});

test("keeps the release comparison unlisted, noindex and usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/statistics/review-34008375ce2a4689");
  await expect(page.locator("meta[name=robots]").first()).toHaveAttribute("content", /noindex/);
  const card = page.getByRole("region", { name: "Release adoption" });
  await card.getByText("View data").click();
  await expect(card.getByRole("row")).toHaveCount(32);
  await card.getByRole("textbox", { name: "Release", exact: true }).fill("v1.27.1");
  await card.getByRole("button", { name: "Compare" }).click();
  await expect(card.getByText(/two distinct versions/)).toBeVisible();
  await card.getByRole("textbox", { name: "Release", exact: true }).fill("1.28.0");
  await card.getByRole("button", { name: "Compare" }).click();
  await expect(page).toHaveURL(/release=1.28.0&compare=v1.27.1/);
  await expect(card.getByRole("columnheader", { name: "1.28.0", exact: true })).toBeVisible();
  await card.getByRole("button", { name: "First week" }).click();
  await expect(card.getByRole("row")).toHaveCount(8);
  await expect(page.getByRole("heading", { name: "Issues" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("an unavailable series leaves the other panels usable", async ({ page }) => {
  await page.route("**/analytics/timeseries?*", (route) =>
    new URL(route.request().url()).searchParams.get("metric") === "github_stars"
      ? route.fulfill({ status: 503 })
      : route.continue(),
  );
  await page.goto("/statistics/activity");
  await expect(page.getByRole("alert").filter({ hasText: "Could not load Stars" })).toBeVisible();
  await page.getByRole("region", { name: "Pull requests" }).getByText("View data").click();
  await expect(page.getByRole("table", { name: "Pull requests" })).toBeVisible();
});
