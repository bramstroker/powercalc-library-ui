import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("navigates to a statistics page through the Explore menu and overview", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Explore" }).click();
  await page.getByRole("menuitem", { name: "Library statistics" }).click();

  await expect(page).toHaveURL("/statistics");
  await expect(page.getByRole("heading", { name: "Library statistics" })).toBeVisible();

  await expect(page.getByText("4", { exact: true })).toBeVisible();
  await expect(page.getByText("3", { exact: true })).toBeVisible();
  await expect(
    page
      .getByRole("main")
      .getByRole("link")
      .filter({ has: page.getByRole("heading", { level: 2 }) }),
  ).toHaveCount(5);
  await page.getByRole("link", { name: /Top manufacturers/ }).click();

  await expect(page).toHaveURL("/statistics/top-manufacturers");
  await expect(page.getByRole("heading", { name: "Top manufacturers", level: 1 })).toBeVisible();
});

test("links Contributors to the profile ranking", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Explore" }).click();
  await page.getByRole("menuitem", { name: "Contributors" }).click();

  await expect(page).toHaveURL("/contributors");
  await expect(page.getByRole("heading", { name: "Contributors", level: 1 })).toBeVisible();

  await page.getByRole("link", { name: "View top contributors" }).click();

  await expect(page).toHaveURL("/statistics/top-contributors");
  await expect(
    page.getByRole("heading", { name: "Top contributors by profile count" }),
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

  const heading = page.getByRole("heading", { name: "Top manufacturers", level: 1 });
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
