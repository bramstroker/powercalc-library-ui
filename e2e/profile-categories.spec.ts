import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("lists indexable device-type categories and their profiles", async ({ page }) => {
  await page.goto("/device-types");

  await expect(page.getByRole("heading", { level: 1, name: "Device types" })).toBeVisible();
  const lightCategory = page.getByRole("link", { name: /Light 3 profiles/ });
  const switchCategory = page.getByRole("link", { name: /Smart Switch 1 profile/ });
  await expect(lightCategory).toHaveAttribute("href", "/device-types/light");
  await expect(lightCategory.getByTestId("LightbulbIcon")).toBeVisible();
  await expect(switchCategory.getByTestId("PowerIcon")).toBeVisible();

  await lightCategory.click();
  await expect(page).toHaveURL("/device-types/light");
  await expect(page.getByRole("heading", { level: 1, name: "Light power profiles" })).toBeVisible();
  await expect(page.getByText(/smart bulbs, fixtures, light strips/)).toBeVisible();
  await expect(page.getByTestId("category-profile-list").getByRole("link")).toHaveCount(3);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/device-types/light",
  );
});

test("keeps arbitrary filter URLs out of the index", async ({ page }) => {
  await page.goto("/?manufacturer=Signify&colorMode=hs&unknown=value");

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/",
  );
});

test("keeps local search and category filters usable on a phone after reload", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/device-types/light");
  const input = page.getByRole("searchbox", { name: "Search within this category" });
  await input.fill("Hue E27 230V 806 lm");
  const profiles = page.getByTestId("category-profile-list");
  await expect(profiles.getByRole("link")).toHaveCount(1);
  await expect(profiles).toContainText("LCA001");
  await page.getByRole("combobox", { name: "Manufacturer" }).selectOption("Signify");
  await expect(page).toHaveURL(/manufacturer=Signify/);
  await page.reload();
  await expect(input).toHaveValue("Hue E27 230V 806 lm");
  await expect(profiles.getByRole("link")).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/device-types/light",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(profiles.getByRole("link")).toHaveCount(3);
  await expect(page.getByRole("main").getByRole("link", { name: /Smart bulbs/ })).toHaveAttribute(
    "href",
    "/compare/smart-bulbs",
  );
});
