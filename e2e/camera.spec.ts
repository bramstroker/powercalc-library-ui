import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

const camera = {
  id: "C510W",
  name: "Tapo C510W",
  device_type: "camera",
  calculation_strategy: "fixed",
  created_at: "2026-09-23T21:30:00",
  updated_at: "2026-12-26T09:08:20",
  hash: "01ad7da2275008f08dfeedac07a11d53",
  max_power: 0,
  fields: { vision: { label: "Night vision mode" } },
};

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "tp-link",
            full_name: "TP-Link",
            models: [camera, { ...camera, id: "Other", hash: "unknown", name: "Other camera" }],
          },
        ],
      },
    }),
  );
});

test("compares camera states and spotlight levels without fetching a power template", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  let requests = 0;
  await page.route("**/profile/tp-link/C510W", (route) => {
    requests++;
    return route.abort();
  });
  await page.goto("/profiles/tp-link/c510w");
  const panel = page.getByRole("tabpanel", { name: "Power" });
  await expect(panel.getByRole("row", { name: /Day/ })).toContainText("1.69 W");
  await expect(panel.getByRole("row", { name: /Privacy/ })).toContainText("1.55 W");
  await expect(panel).toContainText("Pan and tilt motors are excluded");
  const chart = panel.getByRole("region", { name: "Power by spotlight level" });
  await expect(chart).toContainText("3.40 W");
  await chart.getByLabel("Camera mode").selectOption("Smart");
  await expect(chart).toContainText("3.42 W");
  await expect(chart).toContainText("3.30 W");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(requests).toBe(0);
});

test("explains which inputs affect a template without interpreting its numbers", async ({
  page,
}) => {
  await page.route("**/profile/tp-link/Other", (route) =>
    route.fulfill({ json: { fixed_config: { power: "{{ 123 if night else 456 }}" } } }),
  );
  await page.goto("/profiles/tp-link/other");
  const panel = page.getByRole("tabpanel", { name: "Power" });
  await expect(panel).toContainText("No single wattage");
  await expect(panel).toContainText("Night vision mode");
  await expect(panel).not.toContainText("123 W");
  await panel.getByRole("button", { name: /View measurement/ }).click();
  await expect(page.getByRole("tab", { name: "Measurement" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});
