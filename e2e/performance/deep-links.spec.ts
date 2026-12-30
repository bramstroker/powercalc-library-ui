import { expect, test } from "@playwright/test";

// These URLs must hydrate the same HTML as / before applying the browser's search parameters.
test("hydrates shared catalogue links without replacing the document", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/?q=ZW117&manufacturer=Aeotec");
  await expect(page.getByRole("textbox", { name: "Search all profiles" })).toHaveValue("ZW117");
  await expect(page.getByText("ZW117", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: /^1 of \d+ (profiles|results)$/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Go to next page" })).toHaveCount(0);
  await expect(page).toHaveTitle("ZW117 · Powercalc profile library");
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  await expect(page.locator('meta[name="twitter:title"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/",
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");

  await page.goto("/?page=2");
  await expect(page.getByText(/^26–50 of /)).toBeVisible();
  expect(errors).toEqual([]);
});
