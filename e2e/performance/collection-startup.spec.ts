import { expect, test } from "@playwright/test";

import budgets from "../../performance-budgets.json";
import { E2E_API_BASE_URL } from "../fixtures/api";

declare global {
  interface Window {
    longestTask: number;
  }
}

// Measure blocking work separately from network latency. Run at native CPU speed
// here so the same limits apply on desktop and in the mobile layout.
for (const path of ["/manufacturers", "/compare/smart-bulbs", "/whats-new"]) {
  test(`limits startup and search work on ${path}`, async ({ page }) => {
    await page.addInitScript(() => {
      window.longestTask = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          window.longestTask = Math.max(window.longestTask, entry.duration);
      }).observe({ type: "longtask", buffered: true });
    });
    const data: string[] = [];
    page.on("request", (request) => {
      if (request.url().startsWith(E2E_API_BASE_URL)) data.push(request.url());
    });
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => window.longestTask)).toBeLessThan(
      budgets.runtime.collectionStartupTaskMs,
    );
    expect(data).toEqual([]);
    if (path === "/whats-new") return;

    if (path === "/manufacturers") {
      const logos = page.getByRole("img", { name: / logo$/ });
      const visible = await logos.count();
      expect(visible).toBeGreaterThan(0);
      expect(visible).toBeLessThan(
        (await page.locator('main a[href^="/manufacturers/"]').count()) / 2,
      );
      await page.locator('main a[href^="/manufacturers/"]').last().scrollIntoViewIfNeeded();
      await expect.poll(() => logos.count()).toBeGreaterThan(visible);
    }
    const field = page.getByLabel(
      path === "/manufacturers" ? "Search manufacturers" : "Find a model or brand",
      { exact: true },
    );
    await field.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      window.longestTask = 0;
    });
    await field.fill("ikea");
    await expect(page).toHaveURL(/[?&]q=ikea/);
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: /matching manufacturer| of / })
        .first(),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => window.longestTask)).toBeLessThan(
      budgets.runtime.collectionSearchTaskMs,
    );
    expect(data).toEqual([]);
  });
}
