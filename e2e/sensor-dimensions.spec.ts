import { expect, test } from "@playwright/test";

import { mockApi, sensors } from "./fixtures/api";

for (const width of [1280, 320]) {
  test(`sensor statistics retain percentages and expose all categories at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockApi(page);
    await page.goto("/analytics/sensor-dimensions?metric=percentage");

    await expect(page.getByText(/can add up to more than 100%/)).toBeVisible();
    await expect(page.getByText("Top 8 of 10 categories.")).toBeVisible();
    const sourceCard = page.getByRole("region", { name: "Source domain" });
    const first = sourceCard.getByRole("listitem").first();
    await expect(sourceCard.getByRole("progressbar")).toHaveCount(8);
    await expect(first.getByText("Light")).toBeVisible();
    await expect(first.getByText("900")).toBeVisible();
    await expect(first.getByText("22.50%")).toBeVisible();
    await expect(first.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "100");
    await expect(sourceCard.getByText("Humidifier")).toHaveCount(0);
    await expect(sourceCard.getByText("Media Player")).toBeVisible();
    await expect(page.getByText("User interface", { exact: true })).toBeVisible();
    await expect(page.getByText("YAML", { exact: true })).toBeVisible();
    await sourceCard.getByRole("button", { name: "Details", exact: true }).click();
    await expect(page).toHaveURL(/by_source_domain\?metric=percentage/);
    const table = page.getByRole("table", { name: "Source domain sensor usage" });
    await expect(table).toBeVisible();
    await expect(table.getByRole("row")).toHaveCount(11);
    await expect(table.getByRole("rowheader", { name: "Humidifier" })).toBeVisible();
    await expect(table.getByRole("row").filter({ hasText: "Light" })).toContainText("22.50%");
    const bars = table.getByRole("progressbar", { includeHidden: true });
    await expect(bars).toHaveCount(10);
    await expect(bars.first()).toHaveAttribute("aria-valuenow", "22.5");
    await expect(bars.first()).toHaveAttribute("aria-valuemax", "100");

    await expect(table.getByRole("columnheader")).toHaveCount(width === 320 ? 3 : 4);
    await expect(table.getByRole("row").nth(1).getByRole("cell").last()).toHaveText("2,700");
    expect(await table.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth)).toBe(
      true,
    );
    await expect(
      page
        .getByRole("navigation", { name: "Breadcrumb" })
        .getByRole("link", { name: "Sensor usage" }),
    ).toHaveAttribute("href", "/analytics/sensor-dimensions?metric=percentage");

    await page.getByRole("combobox", { name: "Metric" }).click();
    await page.getByRole("option", { name: "Installations", exact: true }).click();
    await expect(bars.first()).toHaveAttribute("aria-valuemax", "900");
    await expect(bars.nth(1)).toHaveAttribute("aria-valuenow", "830");
    await page.getByRole("combobox", { name: "Metric" }).click();
    await page.getByRole("option", { name: "Sensors", exact: true }).click();
    await expect(bars.first()).toHaveAttribute("aria-valuemax", "2700");
    await expect(bars.nth(1)).toHaveAttribute("aria-valuenow", "2490");
    await expect(
      page.getByText(
        "Each Powercalc sensor counts separately, even if several belong to one installation.",
      ),
    ).toBeVisible();
    await page.getByRole("button", { name: "Back to overview" }).click();
    await expect(page).toHaveURL(/sensor-dimensions\?metric=count$/);
    await expect(first.getByText("2,700 sensors")).toBeVisible();
    await expect(first.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "2700");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

test("keeps the integration report reachable before the first 1.29.0 reports", async ({ page }) => {
  await mockApi(page);
  await page.goto("/analytics/sensor-dimensions");
  const card = page.locator(".MuiPaper-root").filter({
    has: page.getByRole("heading", { name: "Source integration", exact: true }),
  });
  await expect(card).toContainText("No integration data yet. Powercalc 1.29.0");
  await expect(card.getByRole("progressbar")).toHaveCount(0);
  await card.getByRole("button", { name: "Details" }).click();
  await expect(page).toHaveURL(/by_source_integration\?metric=installation_count/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Source integration" })).toBeVisible();
  await expect(page.getByText(/No integration data yet/)).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

for (const width of [1280, 320]) {
  test(`shows source integrations separately from domains at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockApi(page);
    const integrations = [
      "mqtt",
      "hue",
      "zha",
      "esphome",
      "shelly",
      "zwave_js",
      "custom_plug",
      "unknown",
      "another_custom_integration",
    ].map((key_name, index) => ({
      dimension: "by_source_integration",
      key_name,
      installation_count: 90 - index * 10,
      count: index === 1 ? 150 : 100 - index * 10,
      percentage: Number((((90 - index * 10) / 3840) * 100).toFixed(2)),
    }));
    await page.route("**/analytics/sensors", (route) =>
      route.fulfill({ json: [...sensors, ...integrations] }),
    );
    await page.goto("/analytics/sensor-dimensions?metric=percentage");
    const card = page.locator(".MuiPaper-root").filter({
      has: page.getByRole("heading", { name: "Source integration", exact: true }),
    });
    await expect(card).toContainText("Top 8 of 9 categories.");
    const mqtt = card.getByRole("listitem").filter({ hasText: "MQTT" });
    await expect(mqtt.getByText("90")).toBeVisible();
    await expect(mqtt.getByText("2.34%")).toBeVisible();
    await expect(
      card.getByRole("listitem").filter({ hasText: "Unknown" }).getByText("20"),
    ).toBeVisible();
    await expect(card).not.toContainText("another_custom_integration");
    await expect(
      page.getByRole("progressbar", { name: "Light share of installations" }),
    ).toHaveAttribute("aria-valuenow", "22.5");
    await card.getByRole("button", { name: "Details" }).click();
    await expect(page).toHaveURL(/by_source_integration\?metric=percentage/);
    const table = page.getByRole("table", { name: "Source integration sensor usage" });
    await expect(table.getByRole("rowheader")).toHaveText([
      "MQTT",
      "Philips Hue",
      "ZHA",
      "ESPHome",
      "Shelly",
      "Z-Wave JS",
      "custom_plug",
      "Unknown",
      "another_custom_integration",
    ]);
    await expect(table.getByRole("columnheader", { name: "Sources" })).toBeVisible();
    await expect(page.getByText(/Shares use the full sample/)).toBeVisible();
    await page.getByRole("combobox", { name: "Metric" }).click();
    await page.getByRole("option", { name: "Sources" }).click();
    await expect(table.getByRole("rowheader").first()).toHaveText("Philips Hue");
    await expect(page.getByText(/Each configured source/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByRole("button", { name: "Back to overview" }).click();
    await expect(card.getByRole("listitem").first().getByText("150 sources")).toBeVisible();
  });
}
