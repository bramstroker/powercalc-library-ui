import { expect, test } from "@playwright/test";

import { library, mockApi } from "./fixtures/api";

test.use({ locale: "en-IE" });
test.beforeEach(async ({ page }) => {
  await mockApi(page);
  const bulb = {
    ...library.manufacturers[0].models[0],
    linked_profile: undefined,
    standby_power_estimated: false,
    mains_voltage: 230,
    device_specs: { form_factor: "bulb", socket: "E27", connectivity: ["zigbee"] },
  };
  const plug = {
    ...bulb,
    device_type: "smart_switch",
    device_specs: { form_factor: "plug", connectivity: ["wifi"] },
    standby_power: 0.5,
    standby_power_on: 1,
  };
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "signify",
            full_name: "Signify",
            models: [
              bulb,
              { ...bulb, id: "STRIP", name: "Hue Strip", device_specs: { form_factor: "strip" } },
            ],
          },
          {
            dir_name: "ikea",
            full_name: "IKEA",
            models: [
              {
                ...bulb,
                id: "Bulb",
                name: "Tradfri",
                standby_power: 0.2,
                device_specs: { ...bulb.device_specs, socket: "E14" },
              },
              {
                ...plug,
                id: "Plug",
                name: "Socket",
                device_specs: { form_factor: "plug", connectivity: ["zigbee"] },
                standby_power: 0.1,
                standby_power_on: 0.8,
              },
            ],
          },
          {
            dir_name: "roborock",
            full_name: "Roborock",
            models: [
              { ...plug, id: "P", name: "Wi-Fi plug" },
              {
                ...bulb,
                id: "NewRobot",
                name: "Cleaner",
                device_type: "vacuum_robot",
                standby_power: 2,
              },
              {
                ...bulb,
                id: "EmptyDock",
                name: "Empty dock only",
                device_type: "vacuum_robot",
                standby_power: undefined,
              },
            ],
          },
        ],
      },
    }),
  );
});

test("aligns all research articles with the comparison directory on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
  await page.goto("/compare");
  const directory = await breadcrumb.boundingBox();
  for (const study of [
    "smart-plug-standby-power",
    "smart-bulb-standby-power",
    "smart-speaker-standby-power",
    "smart-bulb-rated-vs-measured-power",
  ]) {
    await page.goto("/research/" + study);
    for (const element of [breadcrumb, page.getByRole("article")]) {
      const bounds = await element.boundingBox();
      expect(bounds?.x).toBe(directory?.x);
      expect(bounds?.width).toBe(directory?.width);
    }
  }
});

test("opens the study and downloads all 63 profiles on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/research");
  await expect(page.getByText(/Live comparisons can include newer profiles/)).toBeVisible();
  await page.getByRole("link", { name: /How much electricity does a smart plug use/ }).click();
  await expect(page).toHaveURL(/research\/smart-plug-standby-power$/);
  const article = page.getByRole("article");
  await expect(article).toContainText("0.378 W");
  await expect(article).toContainText("7.97 kWh");
  await expect(article.getByRole("slider")).toHaveCount(0);
  await expect(article.getByLabel("Electricity price")).toHaveCount(0);
  await expect(article.getByRole("figure")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const pending = page.waitForEvent("download");
  const plugCsv = page.getByRole("link", { name: /Download the data/ });
  await expect(plugCsv).toHaveAttribute("href", "/datasets/smart-plugs-2026-12.csv");
  await plugCsv.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("smart-plugs-2026-12.csv");
  const rows = await (await file.createReadStream()).toArray();
  expect(Buffer.concat(rows).toString().trim().split("\n")).toHaveLength(64);
});

test("updates group medians by schedule and by socket", async ({ page }) => {
  await page.goto("/compare/zigbee-vs-wifi");
  await expect(page.getByText("7.01 kWh", { exact: false }).first()).toBeVisible();
  await page.getByRole("slider").press("Home");
  await expect(
    page.locator("main > div").filter({ hasText: "Zigbee · 1 model" }).first(),
  ).toContainText("0.88 kWh");
  await page.goto("/compare/ikea-vs-hue");
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await page.getByLabel("Socket").selectOption("E14");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.getByText("No matching models")).toBeVisible();
});

test("keeps peak watts separate from standby costs and filters the light rankings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/compare/philips-hue");
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByLabel("Light type").selectOption("strip");
  await page.getByRole("button", { name: "Show 1 result", exact: true }).click();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("9 W");
  await expect(rows).toContainText("3.50 kWh");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "About this comparison" }).click();
  await page.getByRole("link", { name: /All smart bulbs/ }).click();
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Tradfri");
});

test("compares robot standby and skips profiles without a docked measurement", async ({ page }) => {
  await page.goto("/compare/robot-vacuums");
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("2 W");
  await expect(rows).toContainText("17.52 kWh");
  await rows.getByRole("link", { name: /Cleaner/ }).click();
  const estimate = page.getByRole("region", { name: "Energy use" });
  await expect(estimate).toContainText("Docked standby");
  await expect(estimate).toContainText("2 W");
  await expect(page.getByText(/fully charged robot/)).toBeVisible();
  await expect(estimate).toContainText("17.52 kWh");
  await expect(page.getByRole("link", { name: /Compare Robot vacuums/i })).toHaveAttribute(
    "href",
    "/compare/robot-vacuums",
  );
});

test("reaches a searchable Zigbee comparison from the footer without any research articles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/about");
  await page.getByRole("contentinfo").getByRole("link", { name: "Compare devices" }).click();
  await expect(page).toHaveURL("/compare");
  const studyLinks = page.locator('main a[href^="/research"]');
  await expect(studyLinks).toHaveCount(0);
  await page.getByRole("link", { name: /^Zigbee bulb standby power consumption/ }).click();
  await expect(page).toHaveURL("/compare/zigbee-bulbs");
  await expect(studyLinks).toHaveCount(0);
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await page.getByLabel("Find a model or brand").fill("TRÅDFRI E14 230 V");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody tr")).toContainText("IKEA");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/compare/zigbee-bulbs",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("opens the smart bulb study from Lighting and downloads its source data on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/device-types/light");
  await page.getByRole("button", { name: "Compare & research" }).click();
  await page.getByRole("link", { name: /Read the smart bulb study/ }).click();
  await expect(page).toHaveURL("/research/smart-bulb-standby-power");
  const article = page.getByRole("article");
  await expect(article.getByRole("heading", { level: 1 })).toHaveText(
    /How much electricity do smart bulbs use when turned off/,
  );
  await expect(article).toContainText("0.31 W");
  const standby = article.getByRole("listitem").filter({ hasText: "More in standby" });
  await expect(standby).toContainText("80");
  await article.getByRole("slider", { name: "Minutes lit per day" }).press("Home");
  await expect(standby).toContainText("192");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/research/smart-bulb-standby-power",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const pending = page.waitForEvent("download");
  const bulbCsv = article.locator('a[download="smart-bulbs-2026-12.csv"]').first();
  await expect(bulbCsv).toHaveAttribute("href", "/datasets/smart-bulbs-2026-12.csv");
  await bulbCsv.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("smart-bulbs-2026-12.csv");
  const rows = await (await file.createReadStream()).toArray();
  expect(Buffer.concat(rows).toString().trim().split("\n")).toHaveLength(232);
});

for (const study of [
  {
    path: "/research/smart-speaker-standby-power",
    date: "2026-10-31",
    file: "smart-speakers-2026-10.csv",
    rows: 56,
    slider: /Daily playback at 30% volume/,
    before: "87%",
    after: "81%",
    key: "ArrowRight",
  },
  {
    path: "/research/smart-bulb-rated-vs-measured-power",
    date: "2026-11-30",
    file: "bulb-ratings-2026-11.csv",
    rows: 227,
    slider: /Range around rated power/,
    before: "Within range165",
    after: "Within range111",
    key: "Home",
  },
]) {
  test("opens, adjusts and downloads " + study.path, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 780 });
    await page.goto("/compare");
    await page.getByRole("contentinfo").getByRole("link", { name: "Research" }).click();
    await expect(page).toHaveURL("/research");
    await expect(page.getByRole("article")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.locator(`main a[href="${study.path}"]`).click();
    await expect(page).toHaveURL(study.path);
    const article = page.getByRole("article");
    await expect(article.locator("time")).toHaveAttribute("datetime", study.date);
    const figure = article.getByRole("figure");
    await expect(figure).toContainText(study.before);
    await figure.getByRole("slider", { name: study.slider }).press(study.key);
    await expect(figure).toContainText(study.after);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const link = article.getByRole("link", { name: /Download the data/ });
    await expect(link).toHaveAttribute("href", "/datasets/" + study.file);
    const pending = page.waitForEvent("download");
    await link.click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe(study.file);
    const chunks = await (await file.createReadStream()).toArray();
    expect(Buffer.concat(chunks).toString().trim().split("\n")).toHaveLength(study.rows + 1);
  });
}

test("jumps directly to a comparison group and shows devices on the first screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/compare");
  await expect(page.locator('main a[href="/compare/smart-plugs"]')).toBeInViewport({ ratio: 1 });
  await page
    .getByRole("navigation", { name: "Device groups" })
    .getByRole("link", { name: "Speakers" })
    .click();
  await expect(page.locator('main a[href="/compare/soundbars"]')).toBeInViewport();
  await page.goto("/compare/ikea-vs-hue");
  await expect(page.locator("tbody tr").first()).toBeInViewport({ ratio: 1 });
});

test("pairs each study with a separate dataset download", async ({ page }) => {
  await page.goto("/research");
  const studies = page.getByRole("article");
  await expect(studies).toHaveCount(4);
  for (const study of await studies.all()) {
    await expect(study.locator('a[href^="/research/"]')).toHaveCount(1);
    await expect(study.getByRole("link", { name: /^Download CSV for / })).toHaveAttribute(
      "download",
      /\.csv$/,
    );
    await expect(study.locator("a a")).toHaveCount(0);
  }
});
