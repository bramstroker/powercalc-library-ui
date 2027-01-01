import { expect, test } from "@playwright/test";

import { libraryChanges, mockApi } from "./fixtures/api";

const profile = "/profiles/signify/lca001";
const endpoint = "**/profile/signify/LCA001/changes*";
const missing = "/analytics/profiles?view=missing";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("requests the selected profile history only when opened and keeps a shareable tab", async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route(endpoint, (route) => {
    calls.push(route.request().url());
    return route.fulfill({ json: libraryChanges });
  });
  await page.goto(profile);
  const tab = page.getByRole("tab", { name: "History" });
  await expect(tab).toBeVisible();
  expect(calls).toHaveLength(0);
  await tab.click();
  await expect(page).toHaveURL(profile + "?tab=history");
  const history = page.getByRole("tabpanel", { name: "History" });
  await expect(history.getByRole("listitem")).toHaveCount(1);
  expect(calls).toHaveLength(1);
  await expect(history).toContainText("Measurements updated");
  await expect(history).toContainText("September 2, 2026");
  await expect(history).toContainText("Measurement data");
  await expect(history).not.toContainText("Profile corrected");
  await expect(history.getByRole("link", { name: "Bram Gerritsen" })).toHaveAttribute(
    "href",
    "/contributors/bramstroker",
  );
  await expect(history.getByRole("link", { name: "Pull request #5002" })).toHaveAttribute(
    "href",
    libraryChanges.items[0].source.pull_request_url,
  );
  await page.reload();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(history.getByRole("listitem")).toHaveCount(1);
});

test("links to model history from What's new on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/whats-new");
  await page.getByTitle("History for Signify LCA001").click();
  await expect(page).toHaveURL(profile + "?tab=history");
  await expect(page.getByRole("list", { name: "Profile changes" })).toContainText(
    "Improve Signify LCA001 measurements",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("keeps an opaque cursor through an empty page and a retry, and shows previous IDs", async ({
  page,
}) => {
  let failed = false;
  const item = libraryChanges.items[0];
  const change = item.changes[0];
  const cursor = "abc+/=?&x";
  await page.route(endpoint, (route) => {
    if (new URL(route.request().url()).searchParams.get("cursor") !== cursor)
      return route.fulfill({ json: { items: [], next_cursor: cursor } });
    if (!failed) {
      failed = true;
      return route.fulfill({ status: 503, json: {} });
    }
    return route.fulfill({
      json: {
        items: [
          {
            ...item,
            changes: [
              {
                ...change,
                type: "profile_moved",
                previous_profile: { ...change.profile, id: "OLD" },
              },
            ],
            source: { ...item.source, pull_request_url: "https://example.org/pull/42" },
          },
        ],
        next_cursor: cursor,
      },
    });
  });
  await page.goto(profile + "?tab=history");
  await page.getByRole("button", { name: "Load older changes" }).click();
  await page.getByRole("button", { name: "Retry" }).click();
  const panel = page.getByRole("tabpanel", { name: "History" });
  await expect(panel).toContainText("Previously Signify OLD");
  await expect(panel.getByRole("link", { name: /Pull request/ })).toHaveCount(0);
  await expect(panel.getByRole("button", { name: /Load older/ })).toHaveCount(0);
});

test("shows an empty history without implying there were no measurements", async ({ page }) => {
  await page.route(endpoint, (route) => route.fulfill({ json: { items: [], next_cursor: null } }));
  await page.goto(profile + "?tab=history");
  const panel = page.getByRole("tabpanel", { name: "History" });
  await expect(panel).toContainText("No merged pull requests found");
  await expect(panel).toContainText("Last measurement update May 3, 2024");
});

test("checks reported model aliases and offers both GitHub contribution routes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/analytics/missing-profiles", (route) =>
    route.fulfill({
      json: [{ manufacturer: "signify", model: "lwb-010", count: 12, installation_count: 8 }],
    }),
  );
  await page.goto(missing);
  await page.getByRole("link", { name: "Contribute for Signify lwb-010" }).click();
  await expect(page).toHaveURL("/contribute?manufacturer=signify&model=lwb-010");
  const card = page.getByRole("region", { name: "signify lwb-010" });
  await expect(card).toContainText("Possible alias");
  await expect(card.getByRole("link", { name: "Signify LCA001" })).toHaveAttribute("href", profile);
  const href = await card
    .getByRole("link", { name: "Suggest an alias on GitHub" })
    .getAttribute("href");
  expect(new URL(href!).searchParams.get("title")).toContain("signify lwb-010");
  await expect(card.getByRole("link", { name: "Share measurements on GitHub" })).toHaveAttribute(
    "href",
    /discussions\/categories\/finished-measurements$/,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("only shows an earlier report as matched when the library lists its ID or alias", async ({
  page,
}) => {
  let reports = ["lwb010", "lct-010", "unknown"].map((model) => ({
    model,
    manufacturer: "signify",
    count: 10,
    installation_count: 8,
  }));
  await page.route("**/analytics/missing-profiles", (route) => route.fulfill({ json: reports }));
  await page.goto(missing);
  await expect(page.getByRole("table", { name: "Missing profiles" })).toBeVisible();
  await expect(page.getByText("Recently matched models")).toHaveCount(0);
  reports = [];
  await page.reload();
  const matches = page.getByRole("region", { name: "Recently matched models" });
  await expect(matches.getByRole("link")).toHaveCount(1);
  await expect(matches.getByRole("link")).toHaveAttribute("href", profile + "?tab=history");
  await expect(matches).toContainText("lwb010");
  await expect(matches).not.toContainText("lct-010");
});

test("keeps the query and model characters on the path from an empty search to a contribution", async ({
  page,
}) => {
  const model = "a+b / x&y";
  const q = "acme " + model;
  await page.route("**/analytics/missing-profiles", (route) =>
    route.fulfill({
      json: [
        { manufacturer: "acme", model, count: 12, installation_count: 8 },
        { manufacturer: "acme", model: "other", count: 12, installation_count: 8 },
      ],
    }),
  );
  await page.goto("/?" + new URLSearchParams({ q }));
  await page.getByRole("link", { name: "Check missing models" }).click();
  await expect(page.getByRole("searchbox")).toHaveValue(q);
  const links = page.getByRole("table", { name: "Missing profiles" }).getByRole("link");
  await expect(links).toHaveCount(1);
  await links.click();
  const card = page.getByRole("region", { name: q });
  await expect(card).toContainText("No matching identifier");
  await expect(card.getByRole("link", { name: "Search all brands" })).toHaveAttribute(
    "href",
    "/?" + new URLSearchParams({ q: model }),
  );
});
