import { expect, test } from "@playwright/test";

import { SENSOR_DIMENSIONS } from "../../src/config/sensorDimensions.mjs";
import { E2E_API_BASE_URL, sensors, summary } from "../fixtures/api";

test("weekly contributions match the prerendered UTC weeks across DST boundaries", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const session = await page.context().newCDPSession(page);
  let reference: string[][] | undefined;
  for (const timezoneId of ["UTC", "Europe/Amsterdam", "America/New_York"]) {
    await session.send("Emulation.setTimezoneOverride", { timezoneId });
    await page.goto("/statistics/weekly-contributions");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    const rows = await page
      .locator('main table[aria-label="Profiles added"] tbody tr')
      .evaluateAll((trs) =>
        trs.map((tr) => Array.from(tr.children, (cell) => cell.textContent ?? "")),
      );
    expect(rows.reduce((sum, [, count]) => sum + Number(count), 0)).toBe(749);
    expect(rows.every(([date]) => new Date(date).getUTCDay() === 1)).toBe(true);
    reference ??= rows;
    expect(rows).toEqual(reference);
    expect(errors).toEqual([]);
  }
});

test("all analytics reports hydrate their own snapshot before displaying fresh data", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(E2E_API_BASE_URL + "/analytics/summary", (route) =>
    route.fulfill({ json: { ...summary, sampled_installations: 4321 } }),
  );
  await page.route(E2E_API_BASE_URL + "/analytics/sensors", (route) =>
    route.fulfill({ json: sensors.map((item) => ({ ...item, count: item.count + 1 })) }),
  );
  await page.route(E2E_API_BASE_URL + "/analytics/countries", (route) =>
    route.fulfill({ json: [{ country_code: "HK", installation_count: 42, percentage: 1 }] }),
  );
  for (const path of [
    "",
    "/installations",
    "/profiles",
    "/time-series",
    "/sensor-dimensions",
    ...Object.keys(SENSOR_DIMENSIONS).map((key) => "/sensor-dimensions/" + key),
  ]) {
    const response = await page.goto("/analytics" + path);
    expect(await response!.text()).toContain("3,840");
    await expect(page.locator("main")).toContainText("4,321");
    if (path === "/installations") await expect(page.locator("main")).toContainText("Hong Kong");
    expect(errors, path).toEqual([]);
  }
});

test("profile usage reserves the results area while loading and switching views", async ({
  page,
  isMobile,
}) => {
  const stats = Promise.withResolvers<void>();
  await page.route(E2E_API_BASE_URL + "/analytics/profiles", async (route) => {
    await stats.promise;
    await route.continue();
  });
  await page.goto("/analytics/profiles");
  const footer = page.locator("footer");
  await expect(
    page.getByRole("status").filter({ hasText: "Loading profile usage…" }),
  ).toBeVisible();
  await expect(footer).not.toBeInViewport();
  stats.resolve();
  if (isMobile) {
    await expect(page.getByRole("list", { name: "Profile usage" })).toBeVisible();
    await expect(footer).not.toBeInViewport();
    await page.getByRole("button", { name: "Show sortable table" }).click();
  }
  await expect(page.getByRole("grid")).toBeVisible();
  await expect(footer).not.toBeInViewport();
});

test("a cached report rolls forward after hydration without changing a selected date", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date("2028-05-31T00:01:00Z"));
  await page.goto("/analytics/time-series");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("2028-05-30");
  const from = page.getByLabel("From", { exact: true });
  await expect(from).toHaveValue("2028-02-29");
  await expect(page.locator("footer")).toContainText("© 2028 Bram Gerritsen");
  await from.fill("2028-05-01");
  await expect(from).toHaveValue("2028-05-01");
  expect(errors).toEqual([]);
});

test("configuration cards only display API data in production", async ({ page }) => {
  await page.goto("/analytics/installations?example=1");
  await expect(page.getByRole("region", { name: "Configuration entries" })).toContainText(
    "3,750 reporting installations",
  );
  await expect(page.getByText(/fictional/)).toHaveCount(0);
});

test("group sizes load after prerender without exposing development samples", async ({ page }) => {
  await page.goto("/analytics/group-sizes?example=1&width=5");
  await expect(page.getByRole("table", { name: "Group size distribution" })).toContainText("1–5");
  await expect(page.getByRole("rowheader", { name: "51+", exact: true })).toBeVisible();
  await expect(page.getByText(/fictional/)).toHaveCount(0);
});

test("keeps local discovery and health samples out of the production reports", async ({ page }) => {
  for (const path of ["discovery", "sensor-health"]) {
    await page.goto(`/analytics/${path}?example=1`);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByText(/data yet. Results will appear/)).toBeVisible();
    await expect(page.getByText(/figures are fictional/)).toHaveCount(0);
  }
});

test("updates empty outcome reports from the first live counts after hydration", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(E2E_API_BASE_URL + "/analytics/sensors", (route) =>
    route.fulfill({
      json: [
        ...sensors,
        {
          dimension: "by_sensor_state",
          key_name: "available",
          count: 4542,
          installation_count: 7,
          percentage: 0.18,
        },
        {
          dimension: "by_discovery_entity",
          key_name: "already_known",
          count: 122,
          installation_count: 5,
          percentage: 0.13,
        },
      ],
    }),
  );
  for (const [path, expected] of [
    ["discovery", "122 candidates"],
    ["sensor-health", "4,542 sensors"],
  ]) {
    const response = await page.goto("/analytics/" + path);
    expect(await response!.text()).toContain("Results will appear");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.locator("main")).toContainText(expected);
    await expect(page.getByText(/Results will appear/)).toHaveCount(0);
    expect(errors, path).toEqual([]);
  }
});

test("project history hydrates across years and keeps maintainer data out of public snapshots", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date("2028-01-01T00:01:00Z"));
  const overview = await page.goto("/statistics");
  expect(await overview!.text()).toContain("trend-library_authors");
  await expect(page.getByRole("img", { name: "90-day trend" })).toHaveCount(4);
  for (const [path, metric] of [
    ["growth", "library_profiles"],
    ["activity", "github_prs_merged"],
  ]) {
    const response = await page.goto("/statistics/" + path);
    const html = await response!.text();
    expect(html).toContain(metric);
    expect(html).not.toContain("supporter_donations");
    await expect(page.locator("main")).toContainText("Jan 2027 – Dec 2027 UTC");
    await expect(page.locator("main details").first()).toBeVisible();
  }
  for (const [path, title] of [
    ["contributions?period=2025&group=month", "2025-01-01 – 2025-12-31 UTC"],
    ["coverage?by=device", "Current catalog · 2028-01-01"],
  ]) {
    const response = await page.goto("/statistics/" + path);
    expect(await response!.text()).not.toContain("supporter_donations");
    await expect(page.locator("main")).toContainText(title);
    await expect(page.locator("main details").first()).toBeVisible();
  }
  const response = await page.goto("/statistics/review-34008375ce2a4689");
  const html = await response!.text();
  expect(html).toContain("noindex");
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).not.toContain("supporter_donations");
  await expect(page.getByRole("heading", { name: "Release adoption" })).toBeVisible();
  expect(errors).toEqual([]);
});
