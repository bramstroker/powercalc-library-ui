import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("navigates to a statistics page through the Explore menu and overview", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Explore" }).click();
  await page.getByRole("menuitem", { name: "Project statistics" }).click();

  await expect(page).toHaveURL("/statistics");
  await expect(page.getByRole("heading", { name: "Project statistics" })).toBeVisible();

  const totals = page.getByRole("region", { name: "Project totals" });
  for (const [label, count, path] of [
    ["Profiles", "4", "growth"],
    ["Manufacturers", "3", "coverage"],
    ["Contributors", "2", "contributions"],
    ["GitHub stars", "1,450", "activity"],
  ]) {
    const link = totals.getByRole("link", { name: new RegExp("^" + label) });
    await expect(link).toHaveAttribute("href", "/statistics/" + path);
    await expect(link.getByText(count, { exact: true })).toBeVisible();
    await expect(link.getByRole("img", { name: "90-day trend" })).toBeVisible();
  }
  await expect(
    page
      .getByRole("main")
      .getByRole("link")
      .filter({ has: page.getByRole("heading", { level: 2 }) }),
  ).toHaveCount(4);
  await page.getByRole("link", { name: /Library coverage/ }).click();

  await expect(page).toHaveURL("/statistics/coverage");
  await expect(page.getByRole("heading", { name: "Library coverage", level: 1 })).toBeVisible();
});

test("links Contributors to the profile ranking", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Explore" }).click();
  await page.getByRole("menuitem", { name: "Contributors" }).click();

  await expect(page).toHaveURL("/contributors");
  await expect(page.getByRole("heading", { name: "Contributors", level: 1 })).toBeVisible();

  await page.getByRole("link", { name: "View profile contributions" }).click();

  await expect(page).toHaveURL("/statistics/contributions?period=90d");
  await expect(
    page.getByRole("heading", { level: 1, name: "Profile contributions" }),
  ).toBeVisible();
});

test("aggregates the profiles per manufacturer, most common first", async ({ page }) => {
  await page.goto("/statistics/top-manufacturers");

  await expect(page.getByText("3 manufacturers · 4 profiles in the library")).toBeVisible();

  const rows = page.getByRole("row");
  await expect(rows.nth(1)).toContainText("Signify");
  await expect(rows.nth(1)).toContainText("2");
});

test("aggregates the profiles per device type", async ({ page }) => {
  await page.goto("/statistics/top-device-types");

  await expect(page.getByText("2 device types · 4 profiles in the library")).toBeVisible();

  const rows = page.getByRole("row");
  await expect(rows.nth(1)).toContainText("Light");
  await expect(page.getByRole("columnheader", { name: "Share of library" })).toBeVisible();
  await expect(rows.nth(1)).toContainText("75.0%");
  await expect(page.getByRole("link", { name: "Smart Switch" })).toHaveAttribute(
    "href",
    "/?deviceType=smart_switch",
  );
  await expect(rows.nth(1)).toContainText("3");
});

test("places the ranking selector below the heading on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/statistics/top-manufacturers");

  const heading = page.getByRole("heading", { name: "Library coverage", level: 1 });
  const total = page.getByText("3 manufacturers · 4 profiles in the library");
  const selector = page.getByRole("combobox", { name: "Show" });
  await expect(heading).toBeVisible();
  await expect(selector).toBeVisible();
  const totalBox = await total.boundingBox();
  const selectorBox = await selector.boundingBox();
  expect(selectorBox!.y).toBeGreaterThan(totalBox!.y + totalBox!.height);
  expect(selectorBox!.x + selectorBox!.width).toBeLessThanOrEqual(320);

  await selector.click();
  await page.getByRole("option", { name: "10 results", exact: true }).click();
  await expect(selector).toHaveText("10 results");
  await expect(page.getByRole("row")).toHaveCount(4);
});

test("combines counts and shares in a single visible cell on phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of [
    "top-contributors",
    "top-manufacturers",
    "top-device-types",
    "top-measure-devices",
  ]) {
    await page.goto("/statistics/" + path);
    const table = page.getByRole("table");
    await expect(table.getByRole("columnheader")).toHaveCount(3);
    const first = table.getByRole("row").nth(1);
    await expect(first.getByRole("cell").last()).toContainText("%");
    await first.scrollIntoViewIfNeeded();
    await expect(first.getByRole("cell").last()).toBeInViewport({ ratio: 1 });
    expect(await table.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth)).toBe(
      true,
    );
    const link = first.getByRole("rowheader").getByRole("link");
    await page.getByRole("combobox", { name: "Show" }).focus();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
  }
});

test("filters the contributor ranking by chart, keyboard and shareable period", async ({
  page,
}) => {
  await page.goto("/statistics/contributions?period=2024&group=month");
  const ranking = page.getByRole("table", { name: "Top contributors" });
  await expect(ranking.getByRole("row")).toHaveCount(3);
  await expect(ranking.getByRole("row").nth(1)).toContainText("50.0%");
  await page.locator(".MuiBarChart-element").first().click();
  await expect(page).toHaveURL(/bucket=2024-01-01/);
  await expect(ranking.getByRole("row")).toHaveCount(2);
  await expect(ranking).toContainText("bramstroker");
  await expect(ranking).toContainText("100.0%");
  const month = page.getByRole("combobox", { name: "Month" });
  await month.selectOption("2024-03-01");
  await page.reload();
  await expect(month).toHaveValue("2024-03-01");
  await expect(ranking).toContainText("contributor-two");
  await page.getByRole("button", { name: "Clear selection" }).click();
  await expect(ranking.getByRole("row")).toHaveCount(3);
  await page.getByRole("button", { name: "Week", exact: true }).click();
  await expect(page).toHaveURL("/statistics/contributions?period=2024&group=week");
  await expect(page.getByRole("combobox", { name: "Week starting" })).toHaveValue("");
});

test("keeps live project totals when one 90-day history is unavailable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 810 });
  await page.route("**/analytics/timeseries?*", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("metric") === "library_authors") await route.fulfill({ status: 503 });
    else await route.continue();
  });
  // A direct visit has a server-rendered snapshot even if the client cannot refresh it.
  await page.goto("/");
  await page.getByRole("button", { name: "Explore" }).click();
  await page.getByRole("menuitem", { name: "Project statistics" }).click();
  const cards = page.getByRole("region", { name: "Project totals" });
  const authors = cards.getByRole("link", { name: /^Contributors/ });
  await expect(authors.getByText("2", { exact: true })).toBeVisible();
  await expect(authors).toContainText("Trend unavailable");
  await expect(cards.getByRole("img", { name: "90-day trend" })).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await authors.click();
  await expect(page).toHaveURL("/statistics/contributions");
});
