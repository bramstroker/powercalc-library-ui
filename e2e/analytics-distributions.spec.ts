import { expect, test } from "@playwright/test";

import { mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => mockApi(page));

for (const width of [320, 1280]) {
  test(`group sizes keep exact statistics and share bin width at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/analytics/sensor-dimensions");
    await page.getByRole("link", { name: "Group sizes" }).click();
    await expect(page.getByRole("heading", { name: "Group sizes", level: 1 })).toBeVisible();
    await expect(page.locator("dd")).toHaveText(["10", "3.5", "7.9", "5"]);
    await expect(page.locator(".MuiBarChart-element").first()).toBeVisible();
    const table = page.getByRole("table", { name: "Group size distribution" });
    await expect(table.getByRole("rowheader").last()).toHaveText("11+");
    await page.getByRole("combobox", { name: /Bin width/ }).click();
    await page.getByRole("option", { name: "5 sensors", exact: true }).click();
    await expect(page).toHaveURL(/group-sizes\?width=5/);
    await page.reload();
    await expect(table.getByRole("rowheader").first()).toHaveText("1–5");
    await expect(table.getByRole("row").nth(1)).toContainText("90%");
    await expect(table.getByRole("rowheader").last()).toHaveText("51+");
    await expect(page.locator("dd")).toHaveText(["10", "3.5", "7.9", "5"]);
    await page.getByLabel("Show exact sizes").click();
    await expect(table.getByRole("rowheader")).toHaveText(["1", "2", "5", "51"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("distinguishes an unavailable group report from an empty result", async ({ page }) => {
  let offline = true;
  await page.route("**/analytics/group-sizes", (route) =>
    route.request().resourceType() === "document"
      ? route.continue()
      : route.fulfill({ status: offline ? 503 : 200, json: [] }),
  );
  await page.goto("/analytics/group-sizes");
  await expect(page.getByText("Could not load group sizes.")).toBeVisible();
  offline = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("No group sizes have been reported yet.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("YAML usage counts installations, including those with only one YAML sensor", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.route("**/analytics/flags", (route) =>
    route.fulfill({
      json: [
        {
          flag: "yaml_config",
          true_installations: 2,
          false_installations: 2,
          unknown_installations: 1,
          total_installations: 5,
        },
      ],
    }),
  );
  await page.route("**/analytics/sensors", (route) =>
    route.fulfill({
      json: [
        {
          dimension: "by_config_type",
          key_name: "yaml",
          count: 4,
          installation_count: 2,
          percentage: 40,
        },
      ],
    }),
  );
  await page.goto("/analytics/installations");
  const yaml = page
    .getByRole("list", { name: "Feature usage" })
    .getByRole("listitem")
    .filter({ hasText: "At least one YAML sensor" });
  await expect(yaml.getByText("2", { exact: true })).toBeVisible();
  await expect(yaml.getByText("40.00%")).toBeVisible();
  await expect(yaml.getByText("No 2 · Unknown 1")).toBeVisible();
  await page.goto("/analytics/sensor-dimensions?metric=percentage");
  const config = page
    .getByRole("region", { name: "Config type" })
    .getByRole("listitem")
    .filter({ hasText: "YAML" });
  await expect(config.getByText("2", { exact: true })).toBeVisible();
  await expect(config.getByText("40.00%")).toBeVisible();
});

test("groups languages and releases and distinguishes unreported settings", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.route("**/analytics/versions", (route) =>
    route.fulfill({
      json: {
        ha_versions: [],
        powercalc_versions: [
          { version: "v1.28.0", installation_count: 100, percentage: 10 },
          { version: "v1.28.1", installation_count: 50, percentage: 5 },
        ],
      },
    }),
  );
  await page.goto("/analytics/installations");
  const features = page.getByRole("list", { name: "Feature usage" });
  await expect(features.getByText("960")).toBeVisible();
  await expect(features.getByText("No 2,400 · Unknown 480")).toBeVisible();
  await expect(features.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "25");
  const languages = page.getByRole("list", { name: "Installations by language" });
  await expect(languages.getByRole("listitem")).toHaveCount(2);
  await expect(languages.getByRole("listitem").first()).toContainText("170");
  await expect(languages.getByText("4.43%")).toBeVisible();
  await page.getByLabel("Combine variants").click();
  await expect(languages.getByRole("listitem")).toHaveCount(3);
  const versions = page.getByRole("list", { name: "Powercalc versions" });
  await expect(versions.getByText("1.28", { exact: true })).toBeVisible();
  await expect(versions.getByText("150")).toBeVisible();
  await expect(versions.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "15");
  await page.getByLabel("Show patch versions").click();
  await expect(versions.getByText("v1.28.1")).toBeVisible();
  await expect(versions.getByRole("progressbar").last()).toHaveAttribute("aria-valuenow", "5");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const width of [320, 1280]) {
  test(`shows all languages in a dialog with the selected grouping at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("**/analytics/languages", (route) =>
      route.fulfill({
        json: ["en", "de", "nl", "fr", "it", "es", "en-GB"].map((language_code, index) => ({
          language_code,
          installation_count: 70 - index * 10,
          percentage: 7 - index,
        })),
      }),
    );
    await page.goto("/analytics/installations");
    const panel = page.getByRole("region", { name: "Installations by language" });
    const viewAll = panel.getByRole("button", { name: "View all" });
    await expect(panel.getByRole("progressbar").first()).toHaveAttribute("aria-valuenow", "8");
    await expect(panel.getByText("Other")).toBeVisible();
    await viewAll.click();
    const dialog = page.getByRole("dialog");
    const table = dialog.getByRole("table", { name: "Installations by language" });
    await expect(dialog.getByRole("heading")).toHaveText("Installations by language (6)");
    await expect(table.getByRole("rowheader")).toHaveCount(6);
    await expect(table.getByRole("rowheader").last()).toHaveText("Spanish");
    await expect(table.getByRole("row").nth(1)).toContainText("80");
    await expect(table.getByRole("row").nth(1)).toContainText("8.00%");
    expect(await table.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth)).toBe(
      true,
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(viewAll).toBeFocused();
    await panel.getByLabel("Combine variants").click();
    await viewAll.click();
    await expect(dialog.getByRole("heading")).toHaveText("Installations by language (7)");
    await expect(table.getByRole("rowheader")).toHaveCount(7);
    await expect(table.getByRole("row").nth(1)).toContainText("7.00%");
    await dialog.getByRole("button", { name: "close" }).click();
    await expect(dialog).toBeHidden();
    await expect(panel.getByText("Other")).toBeVisible();
  });
}

test("a failed language report leaves the other panels available", async ({ page }) => {
  await page.route("**/analytics/languages", (route) => route.fulfill({ status: 503 }));
  await page.goto("/analytics/installations");
  await expect(page.getByText("Could not load languages.")).toBeVisible();
  await expect(page.getByText("Measure app")).toBeVisible();
});

test("marks the local histogram example as fictional and keeps its mode when changing widths", async ({
  page,
}) => {
  await page.goto("/analytics/group-sizes?example=1");
  await expect(page.getByText(/figures are fictional/)).toBeVisible();
  await page.getByRole("combobox", { name: /Bin width/ }).click();
  await page.getByRole("option", { name: "10 sensors", exact: true }).click();
  await expect(page).toHaveURL(/example=1&width=10/);
  await expect(page.getByRole("rowheader", { name: "31–40" })).toBeVisible();
});
