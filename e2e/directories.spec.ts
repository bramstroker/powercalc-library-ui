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
