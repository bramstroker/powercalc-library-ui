import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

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

test("shows profile inputs and expandable notes without interpreting templates", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/profiles/example/camera");
  const panel = page.getByRole("tabpanel", { name: "Power" });
  await expect(panel.getByText("Night vision increases power use.")).toHaveCount(1);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Example camera.*Night vision increases power use/,
  );
  await expect(panel.getByRole("listitem")).toHaveText(["Night vision mode"]);
  await expect(panel).not.toContainText("123 W");
  await panel.getByRole("button", { name: "Show more" }).click();
  await expect(panel.getByRole("button", { name: "Show less" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await panel.getByRole("button", { name: /View measurement details/ }).click();
  await expect(page.getByRole("tabpanel", { name: "Measurement" })).toContainText("Meter readings");
});

test("explains sparse profiles and preserves measured zero values", async ({ page }) => {
  await page.goto("/profiles/example/sample");
  const panel = page.getByRole("tabpanel", { name: "Power" });
  await expect(panel).toContainText("current device state");
  await expect(panel.getByRole("heading", { level: 3 })).toHaveCount(0);
  await page.goto("/profiles/example/measured");
  await expect(panel).toContainText("0 W");
  await expect(panel).not.toContainText("Settings used by Powercalc");
});
