import { expect, test } from "@playwright/test";

import { mockApi, sensors } from "./fixtures/api";

test.beforeEach(async ({ page }) => mockApi(page));

for (const width of [320, 1280]) {
  test(`shows match rates separately from all outcomes and past decisions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/analytics/discovery?example=1");
    await expect(page.getByText(/figures are fictional/)).toBeVisible();
    const entities = page.getByRole("region", { name: "Entities" });
    await expect(entities.getByText("2,500 candidates")).toBeVisible();
    await expect(entities.getByText("80% match rate")).toBeVisible();
    await expect(entities.getByText("1,600 matches among 2,000 assessed candidates")).toBeVisible();
    await expect(entities.getByRole("listitem")).toHaveCount(6);
    await expect(
      entities.getByRole("listitem").filter({ hasText: "No profile match" }),
    ).toContainText("16%");
    await expect(page.getByRole("region", { name: "Devices" })).toContainText("60% match rate");
    await expect(page.getByRole("region", { name: "Configuration entries" })).toContainText(
      "70% match rate",
    );
    await expect(
      page.getByRole("region", { name: "Saved decisions" }).getByRole("listitem"),
    ).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByRole("link", { name: "View missing profiles" }).click();
    await expect(page).toHaveURL(/profiles\?view=missing/);
  });

  test(`separates sources, sensors, configuration entries, repairs and downloads at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/analytics/sensor-health?example=1");
    await expect(page.getByText(/figures are fictional/)).toBeVisible();
    const loaded = page.getByRole("region", { name: "Loaded sensors" });
    await expect(loaded.getByRole("listitem")).toHaveCount(4);
    await expect(loaded.getByText("94.72%")).toBeVisible();
    const sources = page.getByRole("region", { name: "Primary sources" });
    await expect(sources.getByText("90.38%")).toBeVisible();
    const config = page.getByRole("region", { name: "Configuration entries" });
    await expect(config.getByRole("progressbar")).toHaveCount(7);
    await expect(config.getByRole("progressbar").first()).toHaveAttribute("aria-valuemax", "53");
    await config.getByLabel("Include loaded").click();
    await expect(config.getByRole("progressbar")).toHaveCount(8);
    await expect(config.getByRole("progressbar").first()).toHaveAttribute("aria-valuemax", "4270");
    await expect(
      page.getByRole("region", { name: "Open repairs" }).getByRole("progressbar"),
    ).toHaveCount(3);
    await expect(
      page.getByRole("region", { name: "Profile downloads" }).getByRole("listitem"),
    ).toHaveCount(3);
    const repairs = page.getByRole("region", { name: "Repair resolution" });
    await expect(repairs).toContainText("500 installations");
    await expect(repairs).toContainText("40% of initial repairs");
    await expect(repairs).toContainText("60% of initial repairs");
    await expect(repairs).toContainText("10% of current repairs");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    for (const interval of [3, 7]) {
      await repairs.getByRole("button", { name: interval + " days" }).click();
      await expect(repairs).toContainText("No paired reports yet");
      await expect(repairs).not.toContainText("%");
    }
  });
}

test("keeps empty reports distinct from zero percent", async ({ page }) => {
  for (const path of ["discovery", "sensor-health"]) {
    await page.goto(`/analytics/${path}`);
    await expect(page.getByText(/data yet. Results will appear/)).toBeVisible();
    await expect(page.getByText("0%", { exact: true })).toHaveCount(0);
  }
});

test("uses counts from the sensor endpoint and keeps dedicated reports out of sensor usage", async ({
  page,
}) => {
  const extras = [
    { dimension: "by_discovery_entity", key_name: "no_model_info", count: 40 },
    { dimension: "by_discovery_device", key_name: "no_profile_match", count: 7 },
    { dimension: "by_sensor_state", key_name: "available", count: 9 },
    { dimension: "by_sensor_state", key_name: "unknown", count: 1 },
  ].map((row) => ({ ...row, installation_count: 1, percentage: 0.03 }));
  await page.route("**/analytics/sensors", (route) =>
    route.fulfill({ json: [...sensors, ...extras] }),
  );
  await page.goto("/analytics/sensor-dimensions");
  await expect(page.getByRole("region", { name: "Source domain" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Discovery Entity|Sensor State/i })).toHaveCount(
    0,
  );
  await page.goto("/analytics/sensor-dimensions/by_discovery_entity");
  await expect(page).toHaveURL(/analytics\/discovery$/);
  await expect(page.getByRole("region", { name: "Entities" })).toContainText(
    "No candidates assessed",
  );
  await expect(page.getByRole("region", { name: "Devices" })).toContainText("0% match rate");
  await expect(page.getByRole("region", { name: "Configuration entries" })).toContainText(
    "No counts reported yet.",
  );
  await page.goto("/analytics/sensor-health");
  await expect(page.getByRole("region", { name: "Loaded sensors" }).getByText("90%")).toBeVisible();
  await expect(page.getByRole("region", { name: "Primary sources" })).toContainText(
    "No counts reported yet.",
  );
});

test("uses UTC pairs for each interval and distinguishes zero repairs from no data", async ({
  page,
}) => {
  await page.route("**/analytics/sensors", (route) =>
    route.fulfill({
      json: [{ dimension: "by_repair_type", key_name: "missing_source", count: 14 }],
    }),
  );
  const sample = {
    captured_at: "2027-01-02T00:05:00Z",
    paired_installations: 4,
    repairs_before: 0,
    repairs_after: 0,
    overlapping_repairs: 0,
    affected_before: 0,
    affected_after: 0,
    affected_both: 0,
  };
  await page.route("**/analytics/repair-resolution", (route) =>
    route.fulfill({
      json: [
        {
          ...sample,
          days: 1,
          repairs_before: 5,
          repairs_after: 3,
          overlapping_repairs: 2,
          affected_before: 3,
          affected_after: 2,
          affected_both: 1,
        },
        { ...sample, days: 3, repairs_after: 2, affected_after: 1 },
        { ...sample, days: 7, paired_installations: 0 },
      ],
    }),
  );
  await page.goto("/analytics/sensor-health");
  const repair = page.getByRole("region", { name: "Repair resolution" });
  await expect(repair).toContainText("Down 2 (40%)");
  await expect(repair).toContainText("2 of 3 affected installations (66.67%)");
  await expect(repair).toContainText("1 installation went from none");
  await expect(repair).toContainText("33.33% of current repairs");
  await repair.getByRole("button", { name: "3 days" }).click();
  await expect(repair).toContainText("Dec 30");
  await expect(repair).toContainText("No initial repairs");
  await expect(repair).toContainText("100% of current repairs");
  await expect(repair).not.toContainText(/NaN|Infinity|0 of 0/);
  await repair.getByRole("button", { name: "7 days" }).click();
  await expect(repair).toContainText("No paired reports yet");
  await expect(repair).not.toContainText("%");
});

test("keeps the existing health report visible when repair comparisons are unavailable", async ({
  page,
}) => {
  await page.route("**/analytics/sensors", (route) =>
    route.fulfill({
      json: [{ dimension: "by_repair_type", key_name: "missing_source", count: 14 }],
    }),
  );
  await page.route("**/analytics/repair-resolution", (route) => route.fulfill({ status: 503 }));
  await page.goto("/analytics/sensor-health");
  await expect(page.getByRole("region", { name: "Repair resolution" })).toContainText(
    "temporarily unavailable",
  );
  await expect(page.getByRole("region", { name: "Open repairs" })).toContainText("14");
});
