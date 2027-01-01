import { expect, test } from "@playwright/test";

import { E2E_API_BASE_URL, mockApi, profileStats, sensors } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("highlights link to the matching profile, missing model and sensor report", async ({
  page,
}) => {
  await page.route(E2E_API_BASE_URL + "/analytics/missing-profiles", (route) =>
    route.fulfill({
      json: [
        { manufacturer: "example", model: "A & B", count: 12, installation_count: 6 },
        { manufacturer: "example", model: "other", count: 18, installation_count: 5 },
      ],
    }),
  );
  await page.route(E2E_API_BASE_URL + "/analytics/sensors", (route) =>
    route.fulfill({
      json: [
        { ...sensors[0], dimension: "by_sensor_state", key_name: "available", count: 20 },
        { ...sensors[0], dimension: "by_sensor_state", key_name: "available", count: 10 },
        { ...sensors[0], dimension: "by_sensor_state", key_name: "unavailable", count: 10 },
      ],
    }),
  );
  await page.goto("/statistics/review-34008375ce2a4689");
  const highlights = page.getByRole("region", { name: "Highlights" });
  await expect(highlights.getByRole("link")).toHaveCount(3);
  await expect(highlights.getByRole("link", { name: /75.00%/ })).toHaveAttribute(
    "href",
    "/analytics/sensor-health",
  );
  await highlights.getByRole("link", { name: /Most reported missing model/ }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("A & B");
  await expect(page.getByRole("table", { name: "Missing profiles" })).not.toContainText("other");
  await page.goBack();
  await highlights.getByRole("link", { name: /Most used profile/ }).click();
  await expect(page.getByLabel("Select profile")).toHaveValue("0");
  await expect(page.getByRole("heading", { name: "Filtered profiles (1)" })).toBeVisible();
});

test("selects scatter points, persists filters and keeps unmatched device types accessible", async ({
  page,
}) => {
  await page.route(E2E_API_BASE_URL + "/analytics/profiles", (route) =>
    route.fulfill({
      json: [
        ...profileStats,
        { ...profileStats[0], model: "Small", installation_count: 50, count: 300 },
      ],
    }),
  );
  await page.goto("/analytics/profiles");
  const scatter = page.getByRole("region", { name: "Profile reach and intensity" });
  const markers = scatter.locator(".MuiScatterChart-marker");
  await expect(markers).toHaveCount(1);
  await markers.first().click();
  await expect(page).toHaveURL(/manufacturer=signify&model=LCA001/);
  await expect(scatter.getByRole("status", { name: "Selected profile" })).toContainText(
    "2.50 sensors per installation",
  );
  await scatter.getByRole("button", { name: "Clear selection" }).click();
  await scatter.getByRole("button", { name: "Include smaller profiles" }).click();
  await expect(markers).toHaveCount(2);
  await page.setViewportSize({ width: 320, height: 844 });
  await scatter.getByLabel("Device type").selectOption("unknown");
  await expect(markers).toHaveCount(1);
  await scatter.getByLabel("Select profile").selectOption("0");
  await expect(page).toHaveURL(/model=Small/);
  await page.reload();
  await expect(scatter.getByRole("status", { name: "Selected profile" })).toContainText("Small");
  await expect(scatter.getByLabel("Device type")).toHaveValue("unknown");
  await expect(page.getByRole("list", { name: "Profile usage" })).not.toContainText("LCA001");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("aligns three complete UTC ranges and keeps missing days distinct from zero", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-01-11T00:12:00Z"));
  await page.goto("/analytics/time-series");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("2027-01-10");
  await page.getByLabel("From", { exact: true }).fill("2027-01-01");
  const tables = page.locator("main table");
  await expect(tables).toHaveCount(3);
  for (const table of await tables.all()) {
    await expect(table.locator("tbody tr")).toHaveCount(10);
    await expect(table.locator("tbody tr").nth(2)).toContainText("No data");
  }
  const net = page.getByRole("region", { name: "Net sensor change" });
  await expect(net).toContainText("-38 total · 9 of 10 days reported");
  await net.getByText("View data", { exact: true }).click();
  const data = net.getByRole("table", { name: "Net sensor change" });
  await expect(data).toBeVisible();
  await expect(data.locator("tbody td").last()).toHaveText("0");
  await expect(data.locator("tbody td").first()).toHaveText("-9");
  await expect(data.locator("tbody td").nth(2)).toHaveText("No data");
  await page.getByRole("combobox", { name: "Grouping" }).click();
  await page.getByRole("option", { name: "Week" }).click();
  for (const table of await tables.all()) {
    await expect(table.locator("tbody th")).toHaveText(["2027-01-01", "2027-01-04"]);
  }
  await page.getByRole("combobox", { name: "Grouping" }).click();
  await page.getByRole("option", { name: "Month" }).click();
  await expect(net.locator("tbody td")).toHaveText("-38");
  await page.getByRole("combobox", { name: "Metric" }).click();
  await page.getByRole("option", { name: "New opt-ins" }).click();
  await expect(tables).toHaveCount(1);
  await expect(tables.locator("tbody td")).toHaveText("52");
});

test("shows sample sizes, fractional percentiles and measured zeros", async ({ page }) => {
  await page.goto("/analytics/installations");
  const entries = page.getByRole("region", { name: "Configuration entries" });
  await expect(entries).toContainText("3,750 reporting installations");
  await expect(entries.getByRole("progressbar").last()).toHaveAttribute("aria-valuetext", "43.5");
  const custom = page.getByRole("region", { name: "Installed custom profiles" });
  await expect(custom).toContainText("3,600 reporting installations");
  await expect(custom.getByRole("progressbar").last()).toHaveAttribute("aria-valuetext", "0");
  await page.route(E2E_API_BASE_URL + "/analytics/configuration-stats", (route) =>
    route.fulfill({ json: [] }),
  );
  await page.reload();
  await expect(page.getByText("No counts reported yet.")).toHaveCount(2);
  const previewRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/analytics/configuration-stats"))
      previewRequests.push(request.url());
  });
  await page.goto("/analytics/installations?example=1");
  await expect(page.getByText(/two configuration cards below use fictional/)).toBeVisible();
  expect(previewRequests).toEqual([]);
});
