import { expect, test } from "@playwright/test";

import { library, mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("browses from the Explore menu to a manufacturer and into a profile", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Explore" }).click();
  await page.getByRole("menuitem", { name: "Manufacturers" }).click();

  await expect(page).toHaveURL("/manufacturers");
  await expect(page.getByRole("link", { name: "Powercalc Profile Library" })).toHaveAttribute(
    "href",
    "/",
  );
  await expect(page.getByText("3 manufacturers, 4 profiles")).toBeVisible();

  await page.getByRole("link", { name: /Signify/ }).click();

  await expect(page).toHaveURL("/manufacturers/signify");
  await expect(page.getByRole("heading", { level: 1, name: "Signify" })).toBeVisible();
  await expect(page.getByText("Philips", { exact: true })).toBeHidden();
  await page.getByRole("button", { name: "Discovery aliases (1)" }).click();
  await expect(page.getByText("Philips", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Philips", { exact: true })).toBeHidden();
  await expect(page.getByText("2 profiles across 1 device type")).toBeVisible();

  await page.getByRole("link", { name: /LCA001/ }).click();

  await expect(page).toHaveURL("/profiles/signify/lca001");
});

test("filters the manufacturer index and sorts it by name", async ({ page }) => {
  await page.goto("/manufacturers");

  await page.getByPlaceholder("Search manufacturers").fill("ikea");

  const cards = page.getByTestId("manufacturer-list").getByRole("link");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("IKEA");

  await page.getByPlaceholder("Search manufacturers").fill("Philips");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Signify");
  await expect(cards.first().getByText("Also known as Philips")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("1 matching manufacturer");
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === "true");
  await expect(page.getByRole("status")).toHaveText("1 matching manufacturer");
  await page.getByPlaceholder("Search manufacturers").fill("Philips Hue");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Also known as Philips Hue");
  await page.getByPlaceholder("Search manufacturers").fill("no-such-brand");
  await expect(page.getByRole("status")).toHaveText("0 matching manufacturers");

  await page.getByPlaceholder("Search manufacturers").fill("");
  await expect(page.getByText("Also known as Philips")).toBeHidden();
  await expect(page.getByRole("status")).toBeEmpty();
  await page.getByLabel("Sort by").click();
  await page.getByRole("option", { name: "Name A–Z" }).click();

  await expect(cards.first()).toContainText("IKEA");
  await expect(cards.last()).toContainText("Sonoff");
});

test("keeps the sorting when returning from a manufacturer page", async ({ page }) => {
  await page.goto("/manufacturers");

  await page.getByLabel("Sort by").click();
  await page.getByRole("option", { name: "Name A–Z" }).click();
  await expect(page).toHaveURL("/manufacturers?sort=name");

  await page.getByRole("link", { name: /Signify/ }).click();
  await expect(page).toHaveURL("/manufacturers/signify");

  await page.goBack();

  await expect(page).toHaveURL("/manufacturers?sort=name");
  await expect(page.getByLabel("Sort by")).toHaveText("Name A–Z");
  await expect(page.getByTestId("manufacturer-list").getByRole("link").first()).toContainText(
    "IKEA",
  );
});

test("shows only that manufacturer's profiles on its page", async ({ page }) => {
  await page.goto("/manufacturers/signify");

  await expect(page.getByRole("link", { name: /LCA001/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /LCT010/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /LED1836G9/ })).toBeHidden();

  await page.locator("#main-content").getByRole("link", { name: "Open in library" }).click();

  await expect(page).toHaveURL("/?manufacturer=Signify");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LED1836G9" })).toBeHidden();
});

test("keeps the profile sort of a manufacturer page in the URL", async ({ page }) => {
  await page.goto("/manufacturers/signify");

  const models = page.getByTestId("manufacturer-profile-list").getByRole("heading", { level: 3 });
  await expect(models).toHaveText(["LCA001", "LCT010"]);

  await page.getByRole("button", { name: "Name" }).click();

  await expect(page).toHaveURL("/manufacturers/signify?sort=name");
  await expect(models).toHaveText(["LCT010", "LCA001"]);

  await page.getByRole("link", { name: /LCT010/ }).click();
  await expect(page).toHaveURL("/profiles/signify/lct010");

  await page.goBack();

  await expect(page).toHaveURL("/manufacturers/signify?sort=name");
  await expect(page.getByRole("button", { name: "Name" })).toHaveAttribute("aria-pressed", "true");
});

test("links from the profile logo back to its manufacturer", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  await page.getByRole("link", { name: "View all Signify profiles" }).click();

  await expect(page).toHaveURL("/manufacturers/signify");
});

test("links the top manufacturers table to the manufacturer pages", async ({ page }) => {
  await page.goto("/statistics/top-manufacturers");

  await page.getByRole("link", { name: "Signify", exact: true }).click();

  await expect(page).toHaveURL("/manufacturers/signify");
});

test("shows the brand details a manufacturer carries", async ({ page }) => {
  await page.goto("/manufacturers/signify");

  await expect(page.getByText("Netherlands")).toBeVisible();
  await expect(
    page.getByText("Dutch lighting manufacturer, formerly Philips Lighting."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Brand website" })).toHaveAttribute(
    "href",
    "https://www.signify.com",
  );
});

test("leaves out brand details a manufacturer does not have", async ({ page }) => {
  await page.goto("/manufacturers/ikea");

  await expect(page.getByRole("heading", { level: 1, name: "IKEA" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Brand website" })).toBeHidden();
});

test("keeps the first manufacturer profile in view and groups secondary links on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/manufacturers/signify");
  const list = page.getByTestId("manufacturer-profile-list");
  await expect(list.getByRole("link").first()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("link", { name: "Open in library" })).toHaveAttribute(
    "href",
    "/?manufacturer=Signify",
  );
  const more = page.getByRole("button", { name: "Brand details" });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await more.click();
  await expect(page.getByRole("link", { name: "Brand website" })).toHaveAttribute(
    "href",
    "https://www.signify.com",
  );
  await expect(page.getByRole("link", { name: "Library source" })).toBeVisible();
  await more.click();
  await expect(page.getByRole("link", { name: "Brand website" })).toBeHidden();
});

test("keeps local search and sort when clearing mobile manufacturer filters", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const brand = library.manufacturers[0];
  const models = Array.from({ length: 12 }, (_, i) => ({
    ...brand.models[0],
    id: "ITEM" + i,
    device_type: i === 0 ? "smart_switch" : "light",
    legacy_ids: [],
  }));
  await page.route("**/library/full", (route) =>
    route.fulfill({ json: { manufacturers: [{ ...brand, models }] } }),
  );
  await page.goto("/about");
  await page.getByRole("button", { name: "Explore" }).click();
  await page.getByRole("menuitem", { name: "Manufacturers" }).click();
  await page.getByTestId("manufacturer-list").getByRole("link").first().click();
  await page.getByRole("textbox", { name: "Search within Signify" }).fill("item");
  await page.getByRole("combobox", { name: "Sort by" }).selectOption("name");
  const filters = page.getByRole("button", { name: /^Filters/ });
  await filters.click();
  await page.getByRole("button", { name: "Smart Switch (1)" }).click();
  await page.getByRole("button", { name: "Show 1 result", exact: true }).click();
  await expect(page.getByTestId("manufacturer-profile-list").getByRole("link")).toHaveCount(1);
  await expect(page).toHaveURL(/deviceType=smart_switch/);
  await filters.click();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: "Show 12 results" }).click();
  await expect(page).toHaveURL("/manufacturers/signify?q=item&sort=name");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
