import { expect, test } from "@playwright/test";

import { library, mockApi } from "./fixtures/api";

test.use({ locale: "en-IE" });
test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

for (const width of [320, 1280]) {
  test(
    "compares devices across searches and shares the schedule at " + width + "px",
    async ({ page, context }) => {
      await page.setViewportSize({ width, height: 850 });
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto("/");
      await page.getByRole("button", { name: "Compare", exact: true }).click();
      const first = page.getByRole("checkbox", { name: "Compare Signify LCA001" });
      const second = page.getByRole("checkbox", { name: "Compare IKEA LED1836G9" });
      await first.click();
      await expect(first).toBeChecked();
      const tray = page.getByRole("region", { name: "Comparison selection" });
      await expect(tray.getByRole("link")).toBeDisabled();
      await page.getByRole("textbox", { name: "Search all profiles" }).fill("LED1836G9");
      await expect(first).toHaveCount(0);
      await second.click();
      await expect(tray.getByRole("link", { name: "Compare (2)" })).toBeVisible();
      await expect(page).toHaveURL(/compare=signify%2Flca001%2Cikea%2Fled1836g9/);
      await page.reload();
      await expect(second).toBeChecked();
      await tray.getByRole("link", { name: "Compare (2)" }).click();
      const table = page.getByRole("region", { name: "Device comparison" });
      await expect(table.getByRole("link")).toHaveText(["LCA001", "LED1836G9"]);
      await expect(table.getByText("0.4 W (estimated)")).toBeVisible();
      await expect(table.getByText("84.8 lm/W")).toBeVisible();
      await expect(table.getByText("16.06 kWh")).toBeVisible();
      await expect(table.getByText("Light", { exact: true })).toHaveCount(2);
      await page.getByLabel("Electricity price", { exact: false }).fill("0.5");
      await expect(table.getByText("€8.03")).toBeVisible();
      await page.getByRole("slider").press("Home");
      await expect(table.getByText("3.50 kWh").first()).toBeVisible();
      await page.getByRole("checkbox", { name: "Differences only" }).check();
      await expect(table.getByText("Light", { exact: true })).toHaveCount(0);
      await expect(page).toHaveURL(/hours=0&differences=1/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.getByRole("button", { name: "Copy link" }).click();
      await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
      const url = await page.evaluate(() => navigator.clipboard.readText());
      expect(url).toBe(page.url());
      expect(url).not.toContain("price");
      await page.getByRole("link", { name: "Edit selection" }).click();
      await expect(page.getByRole("textbox", { name: "Search all profiles" })).toHaveValue(
        "LED1836G9",
      );
      await expect(second).toBeChecked();
      await tray.getByRole("link", { name: "Compare (2)" }).click();
      await expect(page).toHaveURL(url);
      await page.goto(url);
      await expect(page.getByRole("checkbox", { name: "Differences only" })).toBeChecked();
      await table.getByRole("link", { name: "LCA001" }).click();
      await page.getByRole("link", { name: "Back to comparison" }).click();
      await expect(page).toHaveURL(url);
    },
  );
}
test("limits the selection, keeps it through pagination and supports removing devices", async ({
  page,
}) => {
  const brand = library.manufacturers[0];
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            ...brand,
            models: Array.from({ length: 26 }, (_, i) => ({
              ...brand.models[0],
              id: "Lamp" + i,
              legacy_ids: [],
            })),
          },
        ],
      },
    }),
  );
  await page.goto("/compare");
  await page.getByRole("link", { name: "Choose devices" }).click();
  const pick = (id: number) =>
    page.getByRole("checkbox", { name: "Compare Signify Lamp" + id, exact: true });
  await pick(0).press("Space");
  await expect(pick(0)).toBeChecked();
  for (const n of [1, 2, 3]) await pick(n).click();
  await expect(pick(4)).toBeDisabled();
  await page.getByRole("button", { name: "Go to next page" }).click();
  await expect(pick(25)).toBeDisabled();
  const tray = page.getByRole("region", { name: "Comparison selection" });
  await tray.getByRole("button", { name: "Remove Signify Lamp0" }).press("Delete");
  await pick(25).click();
  await tray.getByRole("link", { name: "Compare (4)" }).click();
  await expect(
    page.getByRole("region", { name: "Device comparison" }).getByRole("link"),
  ).toHaveText(["Lamp1", "Lamp2", "Lamp3", "Lamp25"]);
  await page.getByRole("link", { name: "Edit selection" }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(tray).toBeHidden();
  await expect(page).toHaveURL("/?page=2");
});
test("handles shared links containing legacy, duplicate and removed models", async ({ page }) => {
  await page.goto("/compare/custom?compare=signify/hue-lca-001,signify/lca001,removed/model");
  await expect(page.getByRole("alert")).toContainText("unavailable");
  await expect(page.getByText(/LCA001 selected/)).toBeVisible();
  await page.getByRole("link", { name: "Select devices" }).click();
  await expect(page.getByRole("checkbox", { name: "Compare Signify LCA001" })).toBeChecked();
});
