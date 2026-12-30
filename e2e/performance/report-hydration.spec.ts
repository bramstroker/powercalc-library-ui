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
      .locator("main table tbody tr")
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
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("2028-05-31");
  const from = page.getByLabel("From", { exact: true });
  await expect(from).toHaveValue("2028-02-29");
  await expect(page.locator("footer")).toContainText("© 2028 Bram Gerritsen");
  await from.fill("2028-05-01");
  await expect(from).toHaveValue("2028-05-01");
  expect(errors).toEqual([]);
});
