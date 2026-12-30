import { expect, test } from "@playwright/test";

import { mockApi, profileStats } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("exposes every usage dashboard from the analytics overview", async ({ page }) => {
  await page.goto("/analytics");

  await expect(page.getByRole("heading", { name: "Usage analytics" })).toBeVisible();
  await expect(page.getByText(/Current sample/)).toHaveText(
    "Current sample · 3,840 installations reporting on at least two days. Learn how to opt in",
  );
  const dashboards = [
    ["View sensor usage", "/analytics/sensor-dimensions"],
    ["View installation statistics", "/analytics/installations"],
    ["View profile usage", "/analytics/profiles"],
    ["View usage over time", "/analytics/time-series"],
  ];
  for (const [name, href] of dashboards) {
    const link = page.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
  }

  await page.getByRole("link", { name: "View usage over time", exact: true }).click();

  await expect(page).toHaveURL("/analytics/time-series");
  await expect(page.getByRole("heading", { name: "New installations over time" })).toBeVisible();
  await page.getByRole("combobox", { name: "Metric" }).click();
  await page.getByRole("option", { name: "Net sensor change" }).click();
  await expect(page.getByText(/A negative value means fewer sensors were reported/)).toBeVisible();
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
  await page.getByRole("link", { name: "View installation statistics" }).click();
  await page.getByRole("button", { name: "View all", exact: true }).click();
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
