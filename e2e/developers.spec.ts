import { expect, test } from "@playwright/test";

import { E2E_API_BASE_URL, mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("copies the selected request, runs it on demand and keeps responses with their examples", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route(E2E_API_BASE_URL + "/devices/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({ json: { model: "LTA004", standby_power_w: 0.3 } });
  });
  await page.addInitScript(() => {
    let copied = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) => {
          copied = text;
        },
        readText: () => copied,
      },
    });
  });
  await page.goto("/developers");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/developers",
  );
  const code = page.locator("pre code");
  await expect(code).toContainText("await fetch(url)");
  await page.getByRole("button", { name: "Python" }).click();
  await page.getByRole("button", { name: /Filter by brand/ }).click();
  await expect(code).toContainText('Request(url, headers={"User-Agent": "PowercalcExample/1.0"})');
  await expect(code).toContainText("manufacturer=Philips");
  await page.getByRole("button", { name: /Search by GTIN/ }).click();
  await expect(code).toContainText("q=8719514328242");
  await page.getByRole("button", { name: /Device details/ }).click();
  await page.getByRole("button", { name: "cURL" }).click();
  const url = await page.getByRole("link", { name: "Open JSON" }).getAttribute("href");
  expect(url).toMatch(/\/devices\/signify\/LTA004$/);
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`curl -fsS '${url}'`);
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Run request" }).click();
  await expect(page.getByLabel("JSON response")).toContainText('"standby_power_w": 0.3');
  expect(requests).toEqual([url]);
  await page.getByRole("button", { name: /Search by model/ }).click();
  await expect(page.getByLabel("JSON response")).toHaveCount(0);
});

test("keeps the examples usable on narrow screens and recovers from a failed request", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto("/developers");
  await page.getByRole("button", { name: /Filter by brand/ }).click();
  await page.route("**/devices/search?*", (route) => route.fulfill({ status: 503 }), { times: 1 });
  const run = page.getByRole("button", { name: "Run request" });
  await run.click();
  await expect(page.getByRole("alert")).toContainText("Could not load the response");
  await page.route("**/devices/search?*", (route) =>
    route.fulfill({ json: { items: [], total: 0 } }),
  );
  await run.click();
  await expect(page.getByLabel("JSON response")).toContainText('"total": 0');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
