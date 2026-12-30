import { expect, test } from "@playwright/test";

import { library, mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  const manufacturer = library.manufacturers[0];
  const model = manufacturer.models[0];
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            ...manufacturer,
            models: [
              ...Array.from({ length: 29 }, (_, i) => ({
                ...model,
                id: `TEST${String(i).padStart(2, "0")}`,
                aliases: [],
                legacy_ids: [],
              })),
              model,
            ],
          },
        ],
      },
    }),
  );
});

test("keeps the same sorted second page on desktop and mobile", async ({ page }) => {
  await page.goto("/about");
  await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
  const model = page.getByRole("grid").getByRole("columnheader", { name: /Model/ });
  await model.click();
  await expect(model).toHaveAttribute("aria-sort", "ascending");
  await model.click();
  await expect(model).toHaveAttribute("aria-sort", "descending");
  await page.getByRole("button", { name: "Go to next page" }).click();
  const url = "/?sort=modelId&direction=desc&page=2";
  await expect(page).toHaveURL(url);
  const expected = ["TEST03", "TEST02", "TEST01", "TEST00", "LCA001"];
  await expect(page.locator('[role="gridcell"][data-field="modelId"] a')).toHaveText(expected);
  await page.setViewportSize({ width: 390, height: 844 });
  const cards = page.getByTestId("library-card-list").getByRole("heading", { level: 2 });
  await expect(cards).toHaveText(expected);
  await page.getByRole("link", { name: /LCA001/ }).click();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(page).toHaveURL(url);
  await expect(cards).toHaveText(expected);
  const sort = page.getByRole("combobox", { name: "Sort profiles by" });
  await expect(sort).toHaveValue("modelId");
  await page.getByRole("button", { name: "Sort ascending" }).click();
  await expect(page).toHaveURL("/?sort=modelId&direction=asc");
  await expect(cards.first()).toHaveText("LCA001");
  await sort.selectOption("");
  await expect(page).toHaveURL("/");
  await expect(cards.first()).toHaveText("TEST00");
});

for (const viewport of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`restores page two after a profile visit at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    // Start on a page without library data so the client loads the larger fixture.
    await page.goto("/about");
    await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
    await page.getByRole("button", { name: "Go to next page" }).click();
    await expect(page).toHaveURL("/?page=2");
    // The grid can schedule a page reset after rendering; verify the page remains stable.
    await page.waitForTimeout(500);
    await expect(page.getByText("26–30 of 30")).toBeVisible();
    await page
      .getByRole("link", {
        name: viewport.width < 600 ? /LCA001/ : "LCA001",
        exact: viewport.width > 600,
      })
      .click();
    await page.getByRole("link", { name: "Back to results" }).click();
    await expect(page).toHaveURL("/?page=2");
    // The grid can schedule a page reset after rendering; verify the page remains stable.
    await page.waitForTimeout(500);
    await expect(page.getByText("26–30 of 30")).toBeVisible();
  });
}
