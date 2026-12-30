import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.use({ locale: "en-IE" });

const basic = {
  id: "sample",
  name: "Sample",
  device_type: "ups",
  calculation_strategy: "fixed",
  created_at: "2026-09-23T21:30:00",
  updated_at: "2026-12-26T09:08:20",
  max_power: 0,
};

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "example",
            full_name: "Example",
            models: [
              basic,
              {
                ...basic,
                id: "typical",
                device_type: "camera",
                typical_power: 2.345,
                typical_power_description:
                  "12 hours of daylight and 12 hours of infrared night vision.",
              },
              {
                ...basic,
                id: "mixed",
                device_type: "smart_switch",
                typical_power: 2.85,
                standby_power: 0.4,
                standby_power_on: 1.2,
              },
              {
                ...basic,
                id: "camera",
                device_type: "camera",
                description: "Night vision increases power use.",
                fields: {
                  vision: { label: "Night vision mode" },
                  extra: {},
                  other: { label: " Night vision mode " },
                },
                measure_description: "Meter readings were recorded at night. ".repeat(10),
              },
              {
                ...basic,
                id: "measured",
                standby_power: 0,
                fields: { factor: { label: "Power factor" } },
              },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/profile/example/*", (route) =>
    route.fulfill({ json: { fixed_config: { power: "{{ 123 if night else 456 }}" } } }),
  );
});

test("uses a 24-hour estimate for energy and cost without an operating state", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/profiles/example/typical");
  const bar = page.getByRole("region", { name: "Energy use" });
  for (const value of [
    "Typical power",
    "2.345 W",
    "56.28 Wh",
    "1.71 kWh",
    "Typical annual use",
    "20.54 kWh",
    "12 hours of infrared night vision",
  ]) {
    await expect(bar).toContainText(value);
  }
  await bar.getByLabel(/Electricity price/).fill("0.6");
  await expect(bar).toContainText("€12.33");
  await page.reload();
  await expect(bar.getByText("€12.33", { exact: true })).toBeVisible();
  await expect(bar.getByLabel(/Electricity price/)).toHaveValue("0.6");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("prefers typical power over standby while retaining switch readings", async ({ page }) => {
  await page.goto("/profiles/example/mixed");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar).toContainText("24.97 kWh");
  await expect(bar).not.toContainText("Year switched off");
  await expect(page.getByRole("region", { name: "Power consumption" })).toContainText("0.4 W");
  await expect(page.getByRole("region", { name: "Power consumption" })).toContainText("1.2 W");
});

test("keeps technical notes in Measurement details and profile inputs in Power", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/profiles/example/camera");
  const panel = page.getByRole("region", { name: "Power consumption" });
  await expect(panel.getByText("Night vision increases power use.")).toHaveCount(1);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Example camera.*Night vision increases power use/,
  );
  await expect(panel.getByRole("listitem")).toHaveText(["Night vision mode"]);
  await expect(panel).not.toContainText("123 W");
  await expect(panel).not.toContainText("Measurement notes");
  await expect(panel).not.toContainText("Meter readings");
  await page.getByRole("tab", { name: "Measurement details" }).click();
  const details = page.getByRole("tabpanel", { name: "Measurement details", exact: true });
  await expect(details).toContainText("Measurement notes");
  await expect(details).toContainText("Meter readings");
  await details.getByRole("button", { name: "Show more" }).click();
  await expect(details.getByRole("button", { name: "Show less" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("explains sparse profiles and preserves measured zero values", async ({ page }) => {
  await page.goto("/profiles/example/sample");
  const panel = page.getByRole("region", { name: "Power consumption" });
  await expect(panel).toContainText("current device state");
  await expect(panel.getByRole("heading", { level: 3 })).toHaveCount(0);
  await page.goto("/profiles/example/measured");
  await expect(panel).toContainText("0 W");
  await expect(panel).not.toContainText("Settings used by Powercalc");
});
