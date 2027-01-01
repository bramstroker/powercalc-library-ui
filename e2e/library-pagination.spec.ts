import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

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

const sortByModelDescending = async (page: Page) => {
  const model = page.getByRole("grid").getByRole("columnheader", { name: /Model/ });
  await model.click();
  await expect(model).toHaveAttribute("aria-sort", "ascending");
  await model.click();
  await expect(model).toHaveAttribute("aria-sort", "descending");
};

test("keeps the same sorted second page on desktop and mobile", async ({ page }) => {
  await page.goto("/about");
  await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
  await sortByModelDescending(page);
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

test("downloads the complete filtered and sorted selection from page two", async ({ page }) => {
  await page.goto("/about");
  await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
  await expect(page.getByText("1–25 of 30")).toBeVisible();
  await page.getByRole("textbox", { name: "Search all profiles" }).fill("TEST");
  await expect(page.getByText("1–25 of 29")).toBeVisible();
  await sortByModelDescending(page);
  await page.getByRole("button", { name: "Go to next page" }).click();
  await expect(page).toHaveURL("/?q=TEST&sort=modelId&direction=desc&page=2");
  await expect(page.getByText("26–29 of 29")).toBeVisible();
  await expect(page.locator('[role="gridcell"][data-field="modelId"] a')).toHaveText([
    "TEST03",
    "TEST02",
    "TEST01",
    "TEST00",
  ]);
  const trigger = page.getByRole("button", { name: "Export", exact: true });
  const expected = Array.from({ length: 29 }, (_, i) => "TEST" + String(28 - i).padStart(2, "0"));
  for (const format of ["JSON", "CSV"]) {
    if (format === "CSV") await page.setViewportSize({ width: 360, height: 800 });
    await trigger.click();
    await expect(page.getByText("Export results (29)")).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download " + format }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("powercalc-profiles." + format.toLowerCase());
    const body = await readFile(await download.path(), "utf8");
    if (format === "JSON") {
      const rows = JSON.parse(body);
      expect(rows.map((row: { model_id: string }) => row.model_id)).toEqual(expected);
      expect(rows[0].profile_url).toBe("https://library.powercalc.nl/profiles/signify/test28");
    } else {
      const [header, ...lines] = body.trim().split("\r\n");
      expect(header).toContain("manufacturer,manufacturer_id,model_id");
      expect(lines.map((line) => line.split(",")[2])).toEqual(expected.map((id) => '"' + id + '"'));
    }
    await expect(page.getByRole("group", { name: "Export search results" })).toBeHidden();
  }
  await page.getByRole("textbox", { name: "Search all profiles" }).fill("not-a-model-zz");
  await expect(trigger).toBeDisabled();
});
