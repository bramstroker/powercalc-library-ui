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
  await expect(estimate).toContainText("Annual estimate");
  await expect(estimate).toContainText("4.12 kWh");
  await expect(estimate).toContainText("€1.61");
  const schedule = page.getByRole("slider", { name: /Switched on per day/ });
  await expect(schedule).toHaveValue("24");
  await estimate.getByRole("button", { name: "8 h", exact: true }).click();
  await expect(estimate).toContainText("2.66 kWh");
  await expect(estimate.locator(".pc-part").first()).toContainText("Switch on");
  await expect(estimate.getByText(/^8 h\/day/)).toBeVisible();
  await expect(estimate.getByText(/^16 h\/day/)).toBeVisible();
  await expect(estimate.locator(".pc-part.idle")).toContainText("1.28 kWh");
  await schedule.press("Home");
  await expect(estimate).toContainText("1.93 kWh");
  await schedule.press("End");
  await expect(estimate).toContainText("4.12 kWh");
  await expect(estimate.getByLabel("Electricity price")).toHaveValue("0.39");
  await expect(page.getByText(/no load rating/)).toBeVisible();
  await expect(page.getByText("Max power", { exact: true })).toHaveCount(0);
  await page.getByLabel("Electricity price").fill("0,50");
  await expect(estimate).toContainText("€2.06");
  await page.getByLabel("Electricity price").fill("-1");
  await expect(estimate.getByRole("alert")).toBeVisible();
  await expect(estimate).toContainText("4.12 kWh —");
  await estimate.getByRole("button", { name: "Reset rate" }).click();
  await expect(estimate).toContainText("IE estimate");
  await expect(estimate).toContainText("€1.61");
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
    await expect(page.getByText("GBP estimate")).toBeVisible();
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
  await expect(page.locator("tbody tr").first()).toBeInViewport();
  const filters = page.getByRole("button", { name: /^Filters/ });
  await filters.click();
  await page.getByLabel("Mains voltage").selectOption("230");
  await page.getByRole("button", { name: "Show 2 results" }).click();
  await expect(page.getByRole("status")).toContainText("2 of 3");
  await page.getByLabel("Sort by").selectOption("descending");
  await expect(page.locator("tbody tr").first()).toContainText("INSPELNING");
  await page.getByRole("slider").press("Home");
  await expect(page.locator("tbody tr").first()).toContainText("1.93 kWh");
  await page.getByLabel("Find a model or brand").fill("ikea e2491");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await filters.click();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: "Show 1 result" }).click();
  await expect(page.getByLabel("Find a model or brand")).toHaveValue("ikea e2491");
  await expect(page.getByLabel("Sort by")).toHaveValue("descending");
  await expect(page.getByRole("slider")).toHaveValue("0");
  await expect(page).not.toHaveURL(/mainsVoltage/);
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

test("keeps comparison filters, sort and schedule when returning from a profile", async ({
  page,
}) => {
  await page.goto("/compare/smart-plugs");
  const search = page.getByLabel("Find a model or brand");
  const voltage = page.getByLabel("Mains voltage");
  const connectivity = page.getByRole("combobox", { name: "Connectivity" });
  const sort = page.getByLabel("Sort by");
  const hours = page.getByRole("slider");
  const profile = page.getByRole("link", { name: "IKEA INSPELNING" });

  await voltage.selectOption("230");
  await connectivity.selectOption("zigbee");
  await sort.selectOption("device");
  await hours.press("Home");
  await search.pressSequentially("ikea e2206");
  await expect(search).toHaveValue("ikea e2206");
  await expect(page).toHaveURL((current) => current.searchParams.get("q") === "ikea e2206");
  const url = new URL(page.url());
  const comparisonPath = url.pathname + url.search;
  expect(Object.fromEntries(url.searchParams)).toEqual({
    mainsVoltage: "230",
    connectivity: "zigbee",
    sort: "device",
    hours: "0",
    q: "ikea e2206",
  });

  await profile.click();
  const back = page.getByRole("link", { name: "Back to results" });
  await expect(back).toHaveAttribute("href", comparisonPath);
  await page.goBack();
  await expect(page).toHaveURL(url.href);
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(hours).toHaveValue("0");

  await profile.click();
  await page.getByRole("tab", { name: "Measurement details" }).click();
  await expect(page.getByRole("link", { name: "Compare smart plugs" })).toHaveAttribute(
    "href",
    comparisonPath,
  );
  await back.click();
  await expect(page).toHaveURL(url.href);
  await page.reload();
  await expect(search).toHaveValue("ikea e2206");
  await expect(voltage).toHaveValue("230");
  await expect(connectivity).toHaveValue("zigbee");
  await expect(sort).toHaveValue("device");
  await expect(hours).toHaveValue("0");
  await expect(page.locator("tbody tr")).toContainText("1.93 kWh");
});

test("opens a shared comparison and removes defaults without dropping unrelated parameters", async ({
  page,
}) => {
  await page.goto("/compare/smart-plugs?ref=share&hours=8&sort=off&connectivity=thread");
  await expect(page.locator("tbody tr")).toContainText("2.66 kWh");
  await expect(page.getByLabel("Sort by")).toHaveValue("off");
  await page.getByRole("slider").press("End");
  await page.getByLabel("Sort by").selectOption("energy");
  await page.getByRole("combobox", { name: "Connectivity" }).selectOption("");
  await expect(page).toHaveURL("/compare/smart-plugs?ref=share");
  await expect(page.locator("tbody tr")).toHaveCount(3);
});

test("ignores stale or unavailable comparison options", async ({ page }) => {
  await page.goto(
    "/compare/smart-plugs?hours=25&sort=bogus&mainsVoltage=999&connectivity=old&socket=E27",
  );
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await expect(page.getByRole("slider")).toHaveValue("24");
  await expect(page.getByLabel("Sort by")).toHaveValue("energy");
  await page.goto("/compare/echo-vs-nest?sort=off&formFactor=plug&connectivity=matter");
  await expect(page.getByLabel("Sort by")).toHaveValue("energy");
  await expect(page.locator("tbody tr")).toHaveCount(1);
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

test("shares half hours across plug comparisons and profiles while keeping prices local", async ({
  page,
}) => {
  await page.goto("/compare/smart-plugs?q=E2491&sort=off&hours=0");
  const slider = page.getByRole("slider");
  const model = page.getByRole("link", { name: /IKEA GRILLPLATS/ });
  await expect(model).toHaveAttribute("href", "/profiles/ikea/e2491?hours=0");
  await slider.press("ArrowRight");
  await expect(model).toHaveAttribute("href", "/profiles/ikea/e2491?hours=0.5");
  await expect(page.locator("tbody tr")).toContainText("1.97 kWh");
  await expect(page.locator('a[href="/compare/zigbee-vs-wifi?hours=0.5"]')).toHaveCount(1);
  await model.click();
  await expect(slider).toHaveValue("0.5");
  await expect(page.locator(".pc-year")).toContainText("1.97 kWh");
  await page.reload();
  await expect(slider).toHaveValue("0.5");
  await page.getByLabel("Electricity price").fill("0,123");
  await page.getByRole("button", { name: "8 h", exact: true }).click();
  await expect(page).toHaveURL("/profiles/ikea/e2491?hours=8");
  const path = "/compare/smart-plugs?q=E2491&sort=off&hours=8";
  await expect(page.getByRole("link", { name: /Compare smart plugs/ })).toHaveAttribute(
    "href",
    path,
  );
  await page.getByRole("link", { name: /Back to results/ }).click();
  await expect(page).toHaveURL(path);
  await expect(slider).toHaveValue("8");
  await expect(page.locator("tbody tr")).toContainText("2.66 kWh");
});

test("distinguishes a small positive amount from zero and an absent price", async ({ page }) => {
  await page.goto("/profiles/ikea/e2491");
  const price = page.getByLabel("Electricity price");
  const annual = page.locator(".pc-year");
  await price.fill("0.001");
  await expect(annual).toContainText("< €0.01");
  await price.fill("0");
  await expect(annual).toContainText("€0.00");
  await price.clear();
  await expect(annual).toContainText("4.12 kWh —");
  await price.fill("0.001");
  await page.locator(".pc-compare").click();
  await expect(page.getByRole("table")).toContainText("< €0.01");
  await page.getByRole("button", { name: "Reset rate" }).click();
  await page.reload();
  await expect(price).toHaveValue("0.39");
});
