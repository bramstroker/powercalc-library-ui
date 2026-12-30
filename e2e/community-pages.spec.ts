import { expect, test } from "@playwright/test";

test("offers a focused path to contribute or request a device", async ({ page }) => {
  await page.goto("/contribute");

  await expect(
    page.getByRole("heading", { level: 1, name: "Contribute a device profile" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Contribute a device profile · Powercalc profile library");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/contribute",
  );
  await expect(page.getByRole("link", { name: "Start measuring" })).toHaveAttribute(
    "href",
    "https://docs.powercalc.nl/contributing/measure/",
  );
  await page.getByRole("link", { name: "see how to request a profile" }).click();
  await expect(
    page.getByRole("link", { name: "Request a light profile", exact: true }),
  ).toBeInViewport();
  await expect(page.getByText(/exact same model/)).toBeVisible();
});

test("documents the library data and links to its public sources", async ({ page }) => {
  await page.goto("/developers");
  await page.getByRole("link", { name: "Profile data · CC BY 4.0", exact: true }).click();
  await expect(page).toHaveURL(/\/about#license-heading$/);
  await expect(page.getByRole("heading", { name: "Profile data license" })).toBeInViewport();

  await expect(
    page.getByRole("heading", { level: 1, name: "About the profile data" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("About the data · Powercalc profile library");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/about",
  );
  await expect(page.getByText(/every hour/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Download the full library JSON" })).toHaveAttribute(
    "href",
    /\/library\/full$/,
  );
  await expect(
    page.getByRole("link", { name: /Creative Commons Attribution 4.0 International/ }),
  ).toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/");
});

test("explains how to assess measurement quality", async ({ page }) => {
  await page.goto("/measurement-quality");

  await expect(page.getByRole("heading", { level: 1, name: "Measurement quality" })).toBeVisible();
  await expect(page).toHaveTitle("Measurement quality · Powercalc profile library");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/measurement-quality",
  );
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(
    "Before using a profile",
  );
  await expect(page.getByRole("heading", { level: 2, name: "LUT quality bands" })).toBeVisible();
  await expect(page.getByText("Excellent: 95–100")).toBeVisible();
  await expect(page.getByText(/Software support is not an accuracy certification/)).toBeVisible();
  await expect(page.getByText(/estimated, not measured/)).toBeVisible();
});

test("keeps information links keyboard accessible and distinguishes public sources", async ({
  page,
}) => {
  await page.goto("/about");
  const source = page.getByRole("link", { name: "Browse the source data" });
  await expect(source).toHaveAttribute("target", "_blank");
  await expect(source).toHaveAttribute("rel", /noopener/);
  await source.focus();
  await page.keyboard.press("Tab");
  const quality = page.getByRole("link", { name: "Understand measurement quality" });
  await expect(quality).toBeFocused();
  await expect(quality).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/measurement-quality");
  await expect(page.getByRole("list", { name: "Profile quality checklist" })).toBeVisible();
});

test("fits directory headings and primary actions on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  for (const path of [
    "/about",
    "/measurement-quality",
    "/contribute",
    "/developers",
    "/research",
    "/compare",
    "/whats-new",
  ]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
