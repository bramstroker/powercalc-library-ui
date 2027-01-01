import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

for (const width of [320, 1280]) {
  test(`opens all four groups from the menu at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await mockApi(page);
    await page.goto("/");
    const exploreButton = page.getByRole("button", { name: "Explore", exact: true });
    const nav = page.getByRole("navigation", { name: "Explore Powercalc" });
    const popover = page.locator("#explore-menu");
    await expect(popover).toBeHidden();

    for (const [name, path, heading] of [
      ["Device types", "/device-types", "Device types"],
      ["Compare devices", "/compare", "Compare smart home power consumption"],
      ["Research", "/research", "Smart home energy research"],
      ["Contributors", "/contributors", "Contributors"],
      ["Developers", "/developers", "Powercalc API"],
      ["Measurement quality", "/measurement-quality", "Measurement quality"],
      ["About", "/about", "About the profile data"],
    ]) {
      await exploreButton.click();
      await expect(nav.getByRole("menu", { name: "Find a device" })).toBeVisible();
      await expect(nav.getByRole("menu", { name: "Help", exact: true })).toBeVisible();
      await expect(nav.getByRole("menu", { name: "Community", exact: true })).toBeVisible();
      await expect(nav.getByRole("menu", { name: "Data & research" })).toBeVisible();
      await expect(nav.getByRole("menuitem", { name: "Quick Start" })).toHaveAttribute(
        "href",
        "https://docs.powercalc.nl/quick-start/",
      );
      await expect(nav.getByRole("menuitem").first()).toBeInViewport({ ratio: 1 });
      await expect(nav.getByRole("menuitem").last()).toBeInViewport({ ratio: 1 });
      expect(await popover.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await nav.getByRole("menuitem", { name, exact: true }).click();
      await expect(page).toHaveURL(path);
      await expect(
        page.getByRole("heading", { name: heading, level: 1, exact: true }),
      ).toBeVisible();
      await expect(popover).toBeHidden();
      await exploreButton.click();
      await expect(nav.getByRole("menuitem", { name, exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await page.keyboard.press("Escape");
      await expect(popover).toBeHidden();
      await expect(exploreButton).toBeFocused();
    }
  });
}

test("marks the current section and limits the currency selector to cost pages", async ({
  page,
}) => {
  await mockApi(page);
  const currency = page.getByRole("combobox", { name: "Electricity currency" });
  const nav = page.getByRole("navigation", { name: "Explore Powercalc" });
  await page.goto("/compare/smart-plugs");
  await expect(currency).toBeVisible();
  await page.getByRole("button", { name: "Explore", exact: true }).click();
  const compare = nav.getByRole("menuitem", { name: "Compare devices" });
  await expect(compare).toHaveAttribute("aria-current", "location");
  await expect(nav.locator("[aria-current]")).toHaveCount(1);
  await nav.getByRole("menuitem", { name: "Device types" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(compare).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/compare");
  await expect(currency).toHaveCount(0);
  await page.goto("/profiles/signify/lca001");
  await expect(currency).toBeVisible();
  await page.goto("/");
  await expect(currency).toHaveCount(0);
});
