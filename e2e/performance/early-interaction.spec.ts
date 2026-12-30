import { expect, test, type Page } from "@playwright/test";

import budgets from "../../performance-budgets.json";

declare global {
  interface Window {
    resultShifts: number;
  }
}

async function beforeHydration(page: Page, path: string, interact: () => Promise<void>) {
  const scripts = Promise.withResolvers<void>();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*.js", async (route) => {
    await scripts.promise;
    await route.continue();
  });
  await page.goto(path, { waitUntil: "commit" });
  try {
    await expect(page.locator("main")).toBeAttached();
    await interact();
  } finally {
    scripts.resolve();
  }
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  expect(errors).toEqual([]);
}

for (const [path, name] of [
  ["/", "Search all profiles"],
  ["/manufacturers?sort=name", "Search manufacturers"],
  ["/compare/smart-bulbs", "Find a model or brand"],
]) {
  test(`keeps typing in ${name} while scripts load`, async ({ page }) => {
    const field = page.getByLabel(name, { exact: true });
    await beforeHydration(page, path, () => field.fill("ikea"));
    await expect(page).toHaveURL(/[?&]q=ikea/);
    if (path.includes("sort")) await expect(page).toHaveURL(/sort=name/);
    await expect(field).toHaveValue("ikea");
    await expect(field).toBeFocused();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: /matching manufacturer| of / })
        .first(),
    ).toBeVisible();
  });
}

test("keeps an early edit to a shared search and restarts pagination", async ({ page }) => {
  const field = page.getByRole("textbox", { name: "Search all profiles" });
  await beforeHydration(page, "/?manufacturer=Aeotec&q=old&page=2", async () => {
    await expect(field).toHaveValue("old");
    await field.fill("ZW117");
  });
  await expect(page).toHaveURL(/q=ZW117/);
  await expect(page).toHaveURL(/manufacturer=Aeotec/);
  await expect(page).not.toHaveURL(/page=2/);
  await expect(field).toHaveValue("ZW117");
  await expect(
    page.getByText(/^1 of \d+ (profiles|results)$/).filter({ visible: true }),
  ).toBeVisible();
});

test("keeps the most recent input while the catalogue API is delayed", async ({ page }) => {
  const catalogue = Promise.withResolvers<void>();
  await page.route("**/library/full", async (route) => {
    await catalogue.promise;
    await route.continue();
  });
  const field = page.getByRole("textbox", { name: "Search all profiles" });
  try {
    await page.goto("/?q=previous", { waitUntil: "domcontentloaded" });
    await expect(field).toHaveValue("previous");
    await field.fill("ZW117");
  } finally {
    catalogue.resolve();
  }
  await expect(page).toHaveURL("/?q=ZW117");
  await expect(
    page.getByText(/^1 of \d+ (profiles|results)$/).filter({ visible: true }),
  ).toBeVisible();
  await expect(field).toHaveValue("ZW117");
});

test("clearing a prefilled search restores the full list", async ({ page }) => {
  const field = page.getByRole("textbox", { name: "Search all profiles" });
  await beforeHydration(page, "/?q=previous", async () => {
    await expect(field).toHaveValue("previous");
    await field.clear();
  });
  await expect(page).toHaveURL("/");
  await expect(field).toHaveValue("");
  await expect(
    page.getByRole("status").filter({ hasText: /^\d+ (profiles|results)$/ }),
  ).toBeVisible();
});

test("global search keeps its own draft until submitted", async ({ page }) => {
  const field = page.getByRole("textbox", { name: "Search all profiles" });
  await beforeHydration(page, "/manufacturers?q=ikea", () => field.fill("ZW117"));
  await expect(page.getByLabel("Search manufacturers")).toHaveValue("ikea");
  await expect(field).toHaveValue("ZW117");
  await field.press("Enter");
  await expect(page).toHaveURL("/?q=ZW117");
});

test("Explore opens immediately and stays open through hydration", async ({ page }) => {
  const link = page.getByRole("menuitem", { name: "Manufacturers", exact: true });
  await beforeHydration(page, "/", async () => {
    await page.getByRole("button", { name: "Explore", exact: true }).click();
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/manufacturers");
    const trigger = await page.locator("#explore-button").boundingBox();
    const menu = await page.locator("#explore-menu").boundingBox();
    expect(menu!.y).toBeGreaterThanOrEqual(trigger!.y + trigger!.height);
  });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL("/manufacturers");
  await expect(link).toBeHidden();
});

const cases = [
  ["/?q=ZW117&manufacturer=Aeotec", /^ZW117$/],
  ["/?q=no-match-zz999", /^No matching profiles$/],
  ["/?manufacturer=Signify", /^Signify$/],
  ["/manufacturers?q=ikea", /^1 matching manufacturer$/],
  ["/contributors?active=1&sort=recent", /^Active in the last 90 days$/],
  ["/whats-new?type=measurement_updated", /^Measurements updated$/],
  ["/compare/smart-plugs?hours=8", /8 h on · 16 h off/],
] as const;

for (const [path, result] of cases) {
  test(`paints only the requested results without shifts on ${path}`, async ({
    page,
    isMobile,
  }) => {
    await page.addInitScript(() => {
      window.resultShifts = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!entry.hadRecentInput) window.resultShifts += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const pending = page.getByRole("status").filter({ hasText: "Loading results" });
    await beforeHydration(page, path, async () => {
      await expect(pending).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator(".pending-results ~ *").filter({ visible: true })).toHaveCount(0);
      if (path === "/?manufacturer=Signify") {
        const links = page.locator(".pending-results").getByRole("link");
        await expect(links).toHaveCount(3);
        await expect(links.first()).toHaveAttribute("href", /^\/profiles\/signify\//);
      } else {
        await expect(page.locator(".pending-results").getByRole("link")).toHaveCount(0);
      }
      // Ensure the pending state has actually painted before the modules arrive.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
    });
    await expect(pending).toBeHidden();
    await expect(page.getByText(result).filter({ visible: true }).first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    const shifts = await page.evaluate(() => window.resultShifts);
    expect(shifts).toBeLessThanOrEqual(isMobile ? budgets.mobile.cls : budgets.desktop.cls);
  });
}

test("uses a native search form before scripts load", async ({ page }) => {
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/manufacturers");
  const field = page.getByRole("textbox", { name: "Search all profiles" });
  await field.fill("ZW117");
  await field.press("Enter");
  await expect(page).toHaveURL("/?q=ZW117");
  await expect(field).toHaveValue("ZW117");
});

test("shows previews only for a single supported filter", async ({ page }) => {
  const links = page.locator(".pending-results").getByRole("link");
  await beforeHydration(page, "/?deviceType=light", async () => {
    await expect(links).toHaveCount(3);
  });
  await beforeHydration(page, "/?deviceType=light&manufacturer=Signify", async () => {
    await expect(page.getByText("Loading results…")).toBeVisible();
    await expect(links).toHaveCount(0);
  });
});
