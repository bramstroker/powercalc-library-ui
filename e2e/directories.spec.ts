import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("supports shared searches and restores device type ordering after a reset", async ({
  page,
}) => {
  await page.goto("/device-types?q=switch&sort=name");
  const list = page.getByTestId("profile-category-list");
  const search = page.getByRole("textbox", { name: "Search device types" });
  await expect(search).toHaveValue("switch");
  await expect(list.getByRole("link")).toHaveCount(1);
  await expect(page.getByLabel("Sort by")).toHaveText("Name A–Z");
  await search.fill("unknown");
  await expect(page.getByText("No device types found")).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(page).toHaveURL("/device-types?sort=name");
  await expect(list.getByRole("link")).toHaveCount(2);
  await page.getByLabel("Sort by").click();
  await page.getByRole("option", { name: "Most profiles" }).click();
  await expect(page).toHaveURL("/device-types");
});

for (const width of [320, 390, 1024, 1440]) {
  test(`directory controls and first result fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const [path, id] of [
      ["manufacturers", "manufacturer-list"],
      ["device-types", "profile-category-list"],
      ["contributors", "contributor-directory"],
    ]) {
      await page.goto("/" + path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCSS(
        "font-size",
        width < 900 ? "30px" : "40px",
      );
      await expect(page.getByLabel("Sort by")).toHaveText("Most profiles");
      await expect(page.getByTestId(id).getByRole("link").first()).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.getByRole("link", { name: "Recent activity", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Recent activity" })).toBeInViewport();
  });
}

test("shows the live style guide and interactive empty state in both colour schemes", async ({
  page,
}) => {
  await page.goto("/developers");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("link", { name: "Library style guide" }).click();
  await expect(page).toHaveURL("/style-guide");
  await page.goto("/style-guide");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  const examples = page.getByTestId("style-examples");
  const field = examples.getByRole("textbox", { name: "Search examples" });
  await field.fill("missing");
  await expect(examples.getByRole("heading", { name: "No examples found" })).toBeVisible();
  await examples.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(examples.getByRole("link")).toHaveCount(3);
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-mui-color-scheme", "light");
  await field.fill("ikea");
  await expect(examples.getByRole("link")).toHaveCount(1);
  await examples.getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(field).toBeFocused();
});

test("keeps a contributor’s filtered profiles accessible on mobile and after a detail visit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contributors");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("textbox", { name: "Search contributors" }).fill("@bramstroker");
  const contributors = page.getByTestId("contributor-directory").getByRole("link");
  await expect(contributors).toHaveCount(1);
  await contributors.click();
  const profiles = page.getByTestId("author-profile-list").getByRole("link");
  await expect(profiles).toHaveCount(2);
  await expect(profiles.first()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { name: "Community impact" })).toBeInViewport();
  await expect(page.getByRole("heading", { name: "Device mix" })).toBeInViewport();
  const details = page.getByRole("button", { name: "Details by device type and manufacturer" });
  await details.click();
  await expect(page.getByRole("heading", { name: "Top manufacturers" })).toBeVisible();
  await details.click();
  await expect(page.getByRole("heading", { name: "Top manufacturers" })).toBeHidden();
  await expect(page.getByRole("table", { name: "Profiles added per month" })).toBeInViewport();
  await page.getByRole("link", { name: "View contributed profiles" }).click();
  await expect(profiles.first()).toBeInViewport({ ratio: 1 });
  await page.getByLabel("Sort by").click();
  await page.getByRole("option", { name: "Newest" }).click();
  const search = page.getByRole("textbox", { name: "Search profiles" });
  await search.fill("spot");
  await expect(profiles).toHaveCount(1);
  await expect(profiles).toContainText("LCT010");
  await page.reload();
  await expect(search).toHaveValue("spot");
  await profiles.click();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(search).toHaveValue("spot");
  await expect(page.getByLabel("Sort by")).toHaveText("Newest");
  await expect(profiles).toHaveCount(1);
  await search.fill("missing");
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(profiles).toHaveCount(2);
  await expect(page.getByLabel("Sort by")).toHaveText("Newest");
});

test("previews contributor tiers and opens recent contributors from the style guide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/style-guide#contributors");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const section = page.getByRole("region", { name: "Contributor cards and tiers" });
  const card = section.getByRole("link");
  await expect(card).toContainText("15 profiles");
  await section.getByRole("button", { name: /No badge/ }).click();
  await expect(card.getByText("1 profile", { exact: true })).toBeVisible();
  await section.getByRole("button").filter({ hasText: "8–14 profiles" }).click();
  await expect(card).toContainText("8 profiles");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button", { name: /active contributors.*Show all/ }).click();
  await expect(page).toHaveURL("/contributors?active=1&sort=recent");
  await expect(page.getByLabel("Sort by")).toHaveText("Recently active");
});
