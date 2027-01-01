import { expect, test } from "@playwright/test";

import { mockApi, profileStats } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("exposes every usage dashboard from the analytics overview", async ({ page }) => {
  await page.goto("/analytics");

  await expect(page.getByRole("heading", { name: "Usage analytics" })).toBeVisible();
  await expect(page.getByText(/Reports use Powercalc analytics/)).toHaveText(
    "Reports use Powercalc analytics from installations reporting on at least two days. Learn how to opt in",
  );
  await expect(page.getByText("3,840", { exact: true })).toBeVisible();
  await expect(page.getByText("128,000", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Learn how to opt in" })).toHaveAttribute(
    "href",
    "https://docs.powercalc.nl/misc/analytics/",
  );
  const dashboards = [
    ["Sensor health", "/analytics/sensor-health"],
    ["Sensor usage", "/analytics/sensor-dimensions"],
    ["Installations", "/analytics/installations"],
    ["Profiles & discovery", "/analytics/profiles"],
  ];
  for (const [name, href] of dashboards) {
    const link = page
      .getByRole("link")
      .filter({ has: page.getByRole("heading", { name, level: 2, exact: true }) });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
  }

  await expect(page.getByRole("region", { name: "Highlights" })).toHaveCount(0);
  await page.getByRole("heading", { name: "Installations", level: 2, exact: true }).click();
  await page.getByRole("link", { name: "Trends", exact: true }).click();

  await expect(page).toHaveURL("/analytics/time-series");
  await expect(page.getByRole("heading", { name: "Usage over time" })).toBeVisible();
  await page.getByRole("combobox", { name: "Metric" }).click();
  await page.getByRole("option", { name: "Net sensor change" }).click();
  await expect(page.getByText(/A negative value means fewer sensors were reported/)).toBeVisible();
});

test("distinguishes Powercalc reports from Home Assistant analytics on both dashboards", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const path of ["/analytics", "/analytics/installations"]) {
    await page.goto(path);
    await expect(page.getByText("Powercalc opt-ins", { exact: true })).toBeVisible();
    await expect(page.getByText("3,840", { exact: true })).toBeVisible();
    await expect(page.getByText("HA Marketplace installs", { exact: true })).toBeVisible();
    await expect(page.getByText("9,100", { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole("link", { name: "Home Assistant Analytics", exact: true }),
    ).toHaveAttribute("href", "https://analytics.home-assistant.io/");
    await expect(page.getByText(/This count only includes Powercalc installs/)).toContainText(
      "Home Assistant estimates that fewer than 1 in 4 of its users opt in.",
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  await expect(page.getByText("33 per installation on average")).toBeVisible();
});

test("uses 30 complete UTC days for both installation trends and the opt-in total", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-03-01T00:15:00Z"));
  const ranges = new Map<string, string[]>();
  await page.route("**/analytics/timeseries?*", async (route) => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    ranges.set(query.metric, [query.from, query.to]);
    await route.fulfill({
      json: {
        query,
        series: [
          {
            name: query.metric,
            points: [
              { ts: "2026-01-29", value: 100 },
              { ts: "2026-01-30", value: 2 },
              { ts: "2026-02-28", value: 5 },
              { ts: "2026-03-01", value: 1 },
            ],
          },
        ],
      },
    });
  });
  await page.goto("/analytics");
  await page.getByRole("link", { name: /Installations/ }).click();
  await expect(page.getByText("7 new opt-ins in 30 days", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "View opt-in trend" })).toHaveAttribute(
    "href",
    "/analytics/time-series?metric=optin_date",
  );
  for (const metric of ["optin_date", "sensors"]) {
    expect(ranges.get(metric)).toEqual(["2026-01-30", "2026-02-28"]);
  }
  const sensor = page.getByRole("link", { name: "View sensor trend" });
  await expect(sensor.getByRole("img", { name: "30-day trend" })).toBeVisible();
  await sensor.click();
  await expect(page.getByRole("combobox", { name: "Metric" })).toHaveText("Net sensor change");
  await expect(page.getByRole("link", { name: "Trends", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("keeps the chart and its controls in view on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/analytics/time-series");
  await expect(page.getByText(/Current sample/)).toContainText("3,840 installations");
  const from = page.getByLabel("From", { exact: true });
  const to = page.getByLabel("To", { exact: true });
  await expect(from).toBeInViewport({ ratio: 1 });
  await expect(to).toBeInViewport({ ratio: 1 });
  expect((await from.boundingBox())!.y).toEqual((await to.boundingBox())!.y);
  const line = page.getByRole("button", { name: "Line chart" });
  const bar = page.getByRole("button", { name: "Bar chart" });
  await expect(line).toHaveAttribute("aria-pressed", "true");
  await bar.click();
  await expect(bar).toHaveAttribute("aria-pressed", "true");
  await expect(line).toHaveAttribute("aria-pressed", "false");
  const barElement = page.locator(".MuiBarChart-element").first();
  await expect(barElement).toBeInViewport();
  // Subpixel SVG bars can return intersection ratios just below 1 even when fully visible.
  const bounds = await barElement.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(844);
  await page.getByRole("combobox", { name: "Grouping" }).click();
  await page.getByRole("option", { name: "Month" }).click();
  await expect(page.getByRole("combobox", { name: "Grouping" })).toHaveText("Month");
});

test("shows the sortable profile grid by default on desktop", async ({ page }) => {
  await page.goto("/analytics/profiles");

  await expect(page.getByText(/One installation can use several profiles/)).toBeVisible();
  const grid = page.getByRole("grid");
  const percentage = grid.getByRole("columnheader", { name: "Share of installations" });
  await expect(percentage).toHaveAttribute("aria-sort", "descending");
  const model = grid.getByRole("columnheader", { name: /Model/ });
  await model.click();
  await expect(model).toHaveAttribute("aria-sort", "ascending");
  await expect(grid.getByRole("link", { name: "LCA001" })).toHaveAttribute(
    "href",
    "/profiles/signify/lca001",
  );
});

test.describe("Mobile profile statistics", () => {
  test.use({ viewport: { width: 390, height: 844 }, locale: "nl-NL" });

  test("omits pagination when all profiles fit on one page", async ({ page }) => {
    await page.goto("/analytics/profiles");
    await expect(page.getByRole("list", { name: "Profile usage" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Go to next page" })).toHaveCount(0);
  });

  test("shows localised usage in a compact list with access to the full grid", async ({ page }) => {
    const rows = Array.from({ length: 25 }, (_, index) => ({
      ...profileStats[0],
      model: `Model-${index}`,
      percentage: index / 10,
    }));
    await page.route("**/analytics/profiles", (route) =>
      route.request().resourceType() === "document"
        ? route.continue()
        : route.fulfill({ json: [...rows, ...profileStats] }),
    );
    await page.goto("/analytics/profiles");

    const list = page.getByRole("list", { name: "Profile usage" });
    await expect(list.getByRole("link").first()).toHaveText("LCA001");
    await expect(list.getByRole("link", { name: "LCA001" })).toHaveAttribute(
      "href",
      "/profiles/signify/lca001",
    );
    await expect(list).toContainText("Signify");
    await expect(list).toContainText("1.200 sensors · 480 installations");
    await expect(list).toContainText("12,5 %");
    await expect(page.getByRole("grid")).toHaveCount(0);
    await page.getByRole("button", { name: "Go to next page" }).click();
    await expect(list.getByRole("link")).toHaveText(["Model-0"]);
    await page.getByRole("button", { name: "Show sortable table" }).click();
    await expect(page.getByRole("grid")).toBeVisible();
    await page.getByRole("button", { name: "Show compact list" }).click();
    await expect(list.getByRole("link")).toHaveText(["Model-0"]);
  });
});

test("keeps country totals and shares visible on narrow phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route("**/analytics/countries", (route) =>
    route.fulfill({
      json: [
        { country_code: "GB", installation_count: 3000, percentage: 75 },
        { country_code: "NL", installation_count: 1000, percentage: 25 },
      ],
    }),
  );
  // The client has a different country sample from the prerender fixture.
  await page.goto("/analytics");
  await page.getByRole("link", { name: "Installations" }).click();
  await page
    .getByRole("region", { name: "Installations by country" })
    .getByRole("button", { name: "View all" })
    .click();
  const table = page.getByRole("table", { name: "Installations by country" });
  await expect(table.getByRole("columnheader")).toHaveCount(3);
  const first = table.getByRole("row").nth(1);
  await expect(first.getByRole("rowheader")).toContainText("United Kingdom");
  await expect(first.getByRole("cell").last()).toContainText("75.00%");
  await expect(first.getByRole("cell").last()).toBeInViewport({ ratio: 1 });
  expect(await table.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(table).toBeHidden();
});

test("shows missing models separately and filters by manufacturer", async ({ page }) => {
  await page.route("**/analytics/missing-profiles", (route) =>
    route.fulfill({
      json: [
        { manufacturer: "signify", model: "lamp-1", count: 15, installation_count: 9 },
        { manufacturer: "acme", model: "lamp-2", count: 20, installation_count: 5 },
      ],
    }),
  );
  await page.goto("/analytics/profiles");
  await page.getByRole("link", { name: "Missing profiles" }).click();
  const table = page.getByRole("table", { name: "Missing profiles" });
  const missingRank = page.getByRole("list", { name: "Missing models by installations" });
  await expect(missingRank.getByRole("listitem").first()).toContainText("Signify lamp-1");
  await expect(table.getByRole("row").nth(1)).toContainText("Signify");
  await expect(table.getByRole("row").nth(1).getByRole("cell")).toHaveText(["9", "15"]);
  await expect(table.locator('a[href^="/profiles/"]')).toHaveCount(0);
  await expect(table.getByRole("link", { name: "Contribute for Signify lamp-1" })).toHaveAttribute(
    "href",
    "/contribute?manufacturer=signify&model=lamp-1",
  );
  await page.setViewportSize({ width: 360, height: 740 });
  const search = page.getByRole("searchbox");
  await search.fill("ACME");
  await expect(table.getByRole("row")).toHaveCount(2);
  await expect(table).toContainText("lamp-2");
  await search.fill("unknown");
  await expect(table).toContainText("No models match");
  await page.getByRole("link", { name: "Profile usage" }).click();
  await expect(page.getByRole("list", { name: "Profile usage" })).toBeVisible();
});

test("shows the reporting threshold on an empty missing profile report", async ({ page }) => {
  await page.route("**/analytics/missing-profiles", (route) => route.fulfill({ json: [] }));
  await page.goto("/analytics/profiles?view=missing");
  await expect(page.getByText(/No unmatched model currently has five/)).toBeVisible();
});

test("keeps the missing profile view when paging and resets the page when searching", async ({
  page,
}) => {
  const rows = Array.from({ length: 26 }, (_, index) => ({
    manufacturer: "acme",
    model: "lamp-" + index,
    count: 40,
    installation_count: 35 - index,
  }));
  await page.route("**/analytics/missing-profiles", (route) => route.fulfill({ json: rows }));
  await page.goto("/analytics/profiles?view=missing");
  const table = page.getByRole("table", { name: "Missing profiles" });
  await page.getByRole("button", { name: "Go to next page" }).click();
  await expect(table).toContainText("lamp-25");
  await expect(page).toHaveURL(/view=missing&page=2/);
  await page.getByRole("searchbox").fill("lamp-0");
  await expect(table).toContainText("lamp-0");
  await expect(page).toHaveURL(/profiles\?view=missing&q=lamp-0$/);
});

for (const width of [320, 1280]) {
  test(`shares the profile ranking without excluding small profiles from search at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/analytics/profiles", (route) =>
      route.request().resourceType() === "document"
        ? route.continue()
        : route.fulfill({
            json: [
              ...profileStats,
              {
                ...profileStats[0],
                model: "Small",
                count: 80,
                installation_count: 10,
                percentage: 0.26,
              },
              {
                ...profileStats[0],
                model: "Cluster",
                count: 600,
                installation_count: 100,
                percentage: 2.6,
              },
            ],
          }),
    );
    await page.goto("/analytics/profiles");
    const top = page.getByRole("list", { name: /Top profiles by/ });
    await expect(top.getByRole("link").first()).toHaveAttribute("href", "/profiles/signify/lca001");
    await page.getByRole("combobox", { name: /Rank by/ }).click();
    await page.getByRole("option", { name: "Sensors per installation" }).click();
    await expect(top.getByRole("link").first()).toContainText("Cluster");
    await expect(top.getByRole("listitem").first()).toContainText("6.00");
    await page.getByRole("searchbox").fill("small");
    await expect(page.getByRole("link", { name: "Small", exact: true })).toBeVisible();
    await expect(top).not.toContainText("Small");
    await page.getByRole("combobox", { name: /Minimum installations/ }).click();
    await page.getByRole("option", { name: "10", exact: true }).click();
    await expect(page).toHaveURL(/rank=average&min=10/);
    await page.reload();
    await expect(top.getByRole("link").first()).toContainText("Small");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("connects profile reports and group size details on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/analytics/profiles");
  const profileNav = page.getByRole("navigation", { name: "Profiles & discovery" });
  await profileNav.getByRole("link", { name: "Discovery", exact: true }).click();
  await expect(page).toHaveURL("/analytics/discovery");
  await profileNav.getByRole("link", { name: "Missing profiles" }).click();
  await expect(page).toHaveURL("/analytics/profiles?view=missing");
  await expect(profileNav.getByRole("link", { name: "Missing profiles" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.goto("/analytics/sensor-dimensions");
  const sensorNav = page.getByRole("navigation", { name: "Sensor usage" });
  await sensorNav.getByRole("link", { name: "Group sizes" }).click();
  await expect(page).toHaveURL("/analytics/group-sizes");
  await sensorNav.getByRole("link", { name: "Categories" }).click();
  await expect(page).toHaveURL("/analytics/sensor-dimensions");
});

test("keeps the installation reports usable when the opt-in trend fails", async ({ page }) => {
  await page.route("**/analytics/timeseries?*", (route) =>
    new URL(route.request().url()).searchParams.get("metric") === "optin_date"
      ? route.fulfill({ status: 503 })
      : route.continue(),
  );
  await page.goto("/analytics");
  await page.getByRole("heading", { level: 2, name: "Installations", exact: true }).click();
  await expect(page.getByRole("link", { name: "View opt-in trend" })).toHaveText(
    "Trend unavailable",
  );
  await expect(
    page.getByRole("link", { name: "View sensor trend" }).getByRole("img"),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Installations by country" })).toBeVisible();
});
