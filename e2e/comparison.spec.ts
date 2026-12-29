import { expect, test } from "@playwright/test";
import { library, mockApi } from "./fixtures/api";

test.use({ locale: "en-IE" });

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  const base = library.manufacturers[2].models[0];
  const plug = {
    ...base,
    device_specs: { form_factor: "plug" },
    standby_power: 0.22,
    standby_power_on: 0.47,
    max_power: 0.47,
    mains_voltage: 230,
    only_self_usage: true,
  };
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "ikea",
            full_name: "IKEA",
            models: [
              {
                ...plug,
                id: "E2491",
                name: "GRILLPLATS",
                device_specs: { ...plug.device_specs, connectivity: ["matter", "thread"] },
              },
              {
                ...plug,
                id: "E2206",
                name: "INSPELNING",
                standby_power_on: 0.8,
                device_specs: { ...plug.device_specs, connectivity: ["zigbee"] },
              },
              {
                ...plug,
                id: "US",
                name: "US plug",
                mains_voltage: 120,
                device_specs: { form_factor: "plug", max_load_watts: 1500 },
              },
            ],
          },
          {
            dir_name: "amazon",
            full_name: "Amazon",
            models: [
              {
                ...base,
                id: "B7W64E",
                name: "Echo Dot",
                device_type: "smart_speaker",
                standby_power: 0.9,
              },
            ],
          },
        ],
      },
    }),
  );
});

test("separates switch readings, costs and connected load", async ({ page }) => {
  await page.goto("/profiles/ikea/e2491");
  const estimate = page.getByRole("region", { name: "Energy use" });
  await expect(estimate).toContainText("Year switched off");
  await expect(estimate).toContainText("1.93 kWh");
  const on = page.getByRole("row", { name: /^On / });
  await expect(on).toContainText("4.12");
  const schedule = page.getByRole("slider", { name: /Switched on per day/ });
  await expect(page.getByText(/2.66 kWh per year/)).toBeVisible();
  await schedule.press("End");
  await expect(page.getByText(/4.12 kWh per year/)).toBeVisible();
  await expect(estimate.getByLabel("Electricity price")).toHaveValue("0.39");
  await expect(on).toContainText("€1.61");
  await expect(page.getByText(/no load rating/)).toBeVisible();
  await expect(page.getByText("Max power", { exact: true })).toHaveCount(0);
  await page.getByLabel("Electricity price").fill("0,50");
  await expect(on).toContainText("€2.06");
  await page.getByLabel("Electricity price").fill("-1");
  await expect(estimate.getByRole("alert")).toBeVisible();
  await expect(page.locator("main a[href='/profiles/ikea/e2206']")).toBeVisible();
  await page.getByRole("link", { name: /Compare smart plugs/ }).click();
  await expect(page.getByRole("table")).toContainText("GRILLPLATS");
  await page.getByRole("link", { name: "IKEA US plug" }).click();
  await expect(estimate).toContainText("Maximum load");
  await expect(estimate).toContainText("1500 W");
});

test("remembers the last valid electricity price across profiles, comparisons and tabs", async ({
  page,
}) => {
  await page.goto("/profiles/ikea/e2491");
  const price = page.getByLabel("Electricity price");
  await price.fill("0,50");
  await page.getByRole("link", { name: /Compare smart plugs/ }).click();
  await expect(price).toHaveValue("0,50");
  await expect(page.locator("tbody tr").filter({ hasText: "GRILLPLATS" })).toContainText("€2.06");
  await price.fill("0.42");
  await price.clear();
  await page.reload();
  await expect(price).toHaveValue("0.42");
  await price.fill("-2");
  await page.goto("/compare/echo-vs-nest");
  await expect(price).toHaveValue("0.42");
  await expect(page.getByRole("table")).toContainText("€3.31");
  await price.fill("0");
  const second = await page.context().newPage();
  await mockApi(second);
  await second.goto("/profiles/sonoff/s31");
  await expect(second.getByLabel("Electricity price")).toHaveValue("0");
  await expect(second.getByText("€0.00", { exact: true })).toBeVisible();
  await second.close();
});

test("keeps the calculator usable when browser storage is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage blocked", "SecurityError");
      },
    });
  });
  await page.goto("/profiles/ikea/e2491");
  await expect(page.getByLabel("Electricity price")).toHaveValue("0.39");
  await page.getByLabel("Electricity price").fill("0.5");
  await expect(page.getByText("€2.06", { exact: true })).toBeVisible();
});

test.describe("electricity currency", () => {
  test.use({ locale: "en-US" });

  test("uses the browser region first and remembers the chosen currency and each tariff", async ({
    page,
  }) => {
    await page.goto("/compare/echo-vs-nest");
    const currency = page.getByRole("combobox", { name: "Electricity currency" });
    const price = page.getByLabel("Electricity price");
    const table = page.getByRole("table");
    await expect(currency).toHaveValue("USD");
    await expect(price).toHaveValue("0.18");
    await expect(table).toContainText("$1.42");
    await price.fill("0.30");
    await expect(table).toContainText("$2.37");
    await currency.selectOption("INR");
    await expect(price).toHaveValue("");
    await expect(table).toContainText("—");
    await currency.selectOption("GBP");
    await expect(price).toHaveValue("0.33");
    await expect(table).toContainText("£2.60");
    await price.fill("0.25");
    await page.reload();
    await expect(currency).toHaveValue("GBP");
    await expect(price).toHaveValue("0.25");
    await expect(table).toContainText("£1.97");
    await currency.selectOption("USD");
    await expect(price).toHaveValue("0.30");
    await expect(table).toContainText("$2.37");
  });
});

test("filters and recalculates both switch states on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/compare/smart-plugs");
  await page.getByLabel("Mains voltage").selectOption("230");
  await expect(page.getByRole("status")).toContainText("2 of 3");
  await page.getByLabel("Sort by").selectOption("descending");
  await expect(page.locator("tbody tr").first()).toContainText("INSPELNING");
  await page.getByRole("slider").press("Home");
  await expect(page.locator("tbody tr").first()).toContainText("1.93 kWh");
  await page.getByLabel("Find a model or brand").fill("ikea e2491");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel("Find a model or brand").fill("none");
  await expect(page.getByText("No devices match these filters.")).toBeVisible();
});

test("matches any supported connection and combines filters", async ({ page }) => {
  await page.goto("/compare/smart-plugs");
  const connectivity = page.getByRole("combobox", { name: "Connectivity" });
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(3);
  for (const type of ["matter", "thread"]) {
    await connectivity.selectOption(type);
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("GRILLPLATS");
    await expect(rows).toContainText("Matter, Thread");
  }
  await page.getByLabel("Mains voltage").selectOption("120");
  await expect(rows).toHaveCount(0);
  await connectivity.selectOption("");
  await expect(rows).toContainText("US plug");
  await page.getByLabel("Mains voltage").selectOption("230");
  await page.getByLabel("Find a model or brand").fill("E2491");
  await connectivity.selectOption("zigbee");
  await expect(rows).toHaveCount(0);
  await page.getByLabel("Find a model or brand").clear();
  await expect(rows).toContainText("INSPELNING");
});

test("compares speakers in standby only", async ({ page }) => {
  await page.goto("/compare/echo-vs-nest");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.getByRole("table")).toContainText("7.88 kWh");
  await expect(page.getByRole("slider")).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Connectivity" })).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/compare/echo-vs-nest",
  );
});
