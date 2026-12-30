import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

for (const width of [320, 1366]) {
  test(`keeps focus visible across navigation and theme changes at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");

    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();

    const explore = page.getByRole("button", { name: "Explore", exact: true });
    await explore.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Browse profiles" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Manufacturers" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(explore).toBeFocused();
    await expect(explore).toHaveCSS("outline-style", "solid");

    await page.keyboard.press("Tab");
    const toggle = page.getByRole("button", { name: "Switch to light mode" });
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-mui-color-scheme", "light");
    await page.getByRole("link", { name: "Meet the contributors" }).press("Enter");
    await expect(page).toHaveURL("/contributors");
    await expect(page.getByRole("main")).toBeFocused();
    await page.reload();
    await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
  });
}

test("reflows navigation, change filters and metrics with 200% text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const path of [
    "/",
    "/whats-new",
    "/statistics",
    "/analytics",
    "/contributors",
    "/compare/smart-plugs",
    "/compare/ikea-vs-hue",
    "/profiles/signify/lca001",
  ]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
    if (path === "/whats-new") {
      await page.getByRole("button", { name: "Updated measurements" }).click();
      await expect(page).toHaveURL("/whats-new?type=measurement_updated");
    }
  }
});
