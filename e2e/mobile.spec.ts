import { expect, test } from "@playwright/test";

import { E2E_API_BASE_URL, library, mockApi } from "./fixtures/api";

// A phone-sized viewport: below the md breakpoint the results become a card list, because a
// five-column table needs roughly twice this width.
test.use({ viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("renders the results as cards instead of a table", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByTestId("library-card-list")).toBeVisible();
  await expect(page.getByRole("grid")).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Search all profiles" })).toHaveAttribute(
    "placeholder",
    "Search",
  );

  await expect(page.getByRole("heading", { name: "LCA001", level: 2 })).toBeVisible();
  await expect(page.getByText("Hue White and Color Ambiance A60")).toBeVisible();
  await expect(page.getByTestId("library-card-list").locator("ul > :not(li)")).toHaveCount(0);
});

test("restores installation sorting without rebuilding the page on reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const sort = page.getByRole("combobox", { name: "Sort profiles by" });
  await page.goto("/?sort=installationCount&direction=desc");
  await expect(sort).toHaveValue("installationCount");
  const response = await page.reload();
  await expect(sort).toHaveValue("installationCount");
  expect(await response?.text()).not.toContain('value="installationCount"');
  expect(errors).toEqual([]);
});

test("changes a shared sort without losing filters on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/?deviceType=light&sort=modelId&direction=desc");
  const sort = page.getByRole("combobox", { name: "Sort profiles by" });
  await expect(sort).toHaveValue("modelId");
  const cards = page.getByTestId("library-card-list").getByRole("heading", { level: 2 });
  await expect(cards).toHaveText(["LED1836G9", "LCT010", "LCA001"]);
  await sort.selectOption("calculationStrategy");
  await expect(page).toHaveURL("/?deviceType=light&sort=calculationStrategy&direction=asc");
  await expect(page.getByText("3 of 4 results", { exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await sort.selectOption("");
  await expect(page).toHaveURL("/?deviceType=light");
});

test("keeps the result count visible alongside a long search and two filters", async ({ page }) => {
  const query = "Philips Hue White and Color Ambiance";
  await page.goto(`/?q=${encodeURIComponent(query)}&manufacturer=Signify&deviceType=light`);
  const count = page.getByText("1 of 4 results", { exact: true });
  await expect(page.getByRole("textbox", { name: "Search all profiles" })).toHaveValue(query);
  await expect(page.getByText(`Search: ${query}`)).toHaveCount(0);
  await expect(page.getByTestId("active-filter-chips")).toContainText("Manufacturer: Signify");
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(count).toBeInViewport();
    expect(await count.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("shows all aliases without following the card link", async ({ page }) => {
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            ...library.manufacturers[0],
            models: [
              { ...library.manufacturers[0].models[0], aliases: ["LWB010", "LWB014", "LWB016"] },
            ],
          },
        ],
      },
    }),
  );
  await page.goto("/about");
  await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
  const button = page.getByRole("button", { name: "+1 more" });
  await button.click();
  await expect(page.getByRole("dialog", { name: "aliases" })).toContainText("LWB016");
  await expect(page).toHaveURL("/");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await page.getByRole("link", { name: /LCA001/ }).click();
  await expect(page).toHaveURL("/profiles/signify/lca001");
});

test("keeps zero-result recovery actions usable", async ({ page }) => {
  await page.goto("/?q=not-a-real-device&manufacturer=Signify");

  const emptyState = page.getByTestId("library-empty-state");
  await expect(emptyState.getByRole("heading", { name: "No matching profiles" })).toBeVisible();
  await expect(emptyState.getByRole("button", { name: "Clear search (2 profiles)" })).toBeVisible();
  await expect(emptyState.getByRole("link", { name: "Measure and contribute" })).toBeVisible();
  await expect(emptyState.locator('a[href*="request-light-models"]')).toHaveCount(0);

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBe(clientWidth);
});

test("does not scroll sideways", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("library-card-list")).toBeVisible();

  const layout = await page.evaluate(() => {
    const clientWidth = document.documentElement.clientWidth;
    const overflowing = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((element) => element.getBoundingClientRect().right > clientWidth + 1)
      .slice(0, 5)
      .map((element) => ({
        element: element.tagName.toLowerCase(),
        className: element.className?.toString().slice(0, 120),
        right: Math.round(element.getBoundingClientRect().right),
        width: Math.round(element.getBoundingClientRect().width),
      }));

    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth,
      overflowing,
    };
  });

  expect(layout, JSON.stringify(layout.overflowing)).toMatchObject({
    scrollWidth: layout.clientWidth,
  });
});

test("keeps time-series controls and charts within the phone viewport", async ({ page }) => {
  await page.goto("/analytics/time-series");
  await expect(page.getByRole("heading", { name: "Usage over time", level: 1 })).toBeVisible();

  const layout = await page.evaluate(() => {
    const clientWidth = document.documentElement.clientWidth;
    const overflowing = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((element) => element.getBoundingClientRect().right > clientWidth + 1)
      .slice(0, 5)
      .map((element) => ({
        element: element.tagName.toLowerCase(),
        className: element.className?.toString().slice(0, 120),
        right: Math.round(element.getBoundingClientRect().right),
        width: Math.round(element.getBoundingClientRect().width),
      }));

    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth,
      overflowing,
    };
  });

  expect(layout, JSON.stringify(layout.overflowing)).toMatchObject({
    scrollWidth: layout.clientWidth,
  });
});

test("stacks the Explore navigation within the phone viewport", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Explore" }).click();

  await expect(page.getByRole("navigation", { name: "Explore Powercalc" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Browse profiles" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Library statistics" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Usage analytics" })).toBeVisible();

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(scrollWidth).toBe(clientWidth);
});

test("keeps the profile within the phone viewport", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await expect(
    page.getByRole("heading", { name: "Philips Hue White and Color Ambiance A60", level: 1 }),
  ).toBeVisible();

  await expect(
    page
      .getByRole("region", { name: "External resources" })
      .getByRole("link", { name: /Blakadder/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
});

test("starts a newly navigated page at the top", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  const authorLink = page.getByRole("link", { name: "Bram Gerritsen" });
  await expect(authorLink).toBeVisible();

  // Scroll on every attempt rather than once. The assertion below is only meaningful from a
  // page that is not already at the top, and on a slow run the profile page is still growing
  // under the first scroll, which leaves it with nothing to do and the window at 0.
  await expect
    .poll(async () => {
      await authorLink.scrollIntoViewIfNeeded();
      return page.evaluate(() => window.scrollY);
    })
    .toBeGreaterThan(0);

  await authorLink.click();

  await expect(page).toHaveURL("/contributors/bramstroker");
  await expect(page.getByRole("heading", { level: 1, name: "Bram Gerritsen" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("groups the profile attributes into sections", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();
  const groups = page.getByTestId("attribute-group");
  // allInnerTexts does not auto-wait, so settle on the rendered page first.
  await expect(groups.first()).toBeVisible();

  const headings = await groups.locator("h2").allTextContents();

  expect(headings.map((text) => text.trim())).toEqual([
    "Power",
    "Measurement",
    "Library",
    "Device",
  ]);
  await expect(page.getByRole("heading", { name: "Device", level: 2, exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Power", level: 2, exact: true })).toBeVisible();

  // Extended power values belong here; headline figures are intentionally not repeated.
  await expect(
    groups.filter({ hasText: "Power" }).first().getByText("Standby power on"),
  ).toBeVisible();
});

test("keeps every profile tab reachable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const baseUrl =
    "https://raw.githubusercontent.com/bramstroker/homeassistant-powercalc/master/profile_library/signify/LCA001";
  await page.route(`${E2E_API_BASE_URL}/download/**`, (route) =>
    route.fulfill({
      json: ["brightness/model.json", "brightness.png", "brightness.svg"].map((path) => ({
        url: `${baseUrl}/${path}`,
        path,
      })),
    }),
  );
  await page.route(`${baseUrl}/brightness.svg`, (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>',
    }),
  );

  await page.goto("/profiles/signify/LCA001");

  await page.getByRole("tab", { name: "Graphs" }).click();

  await expect(page.getByRole("tabpanel").getByText("Brightness", { exact: true })).toBeVisible();
  for (const name of ["Measurement details", "JSON", "Graphs"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("tabpanel", { name, exact: true })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("pairs sensor labels and counts with the corresponding bar", async ({ page }) => {
  await page.goto("/analytics/sensor-dimensions");
  const card = page.getByRole("region", { name: "Source domain" });
  const row = card.getByRole("listitem").filter({ hasText: "Media Player" });
  await expect(row.getByText("760")).toBeVisible();
  await expect(row.getByText("19.00%")).toBeVisible();
  const bar = row.getByRole("progressbar");
  await expect(bar).toHaveAttribute("aria-valuenow", "760");
  await expect(bar).toHaveAttribute("aria-valuemax", "900");
  const labelBox = await row.getByText("Media Player").boundingBox();
  const barBox = await bar.boundingBox();
  expect(barBox!.y).toBeGreaterThanOrEqual(labelBox!.y + labelBox!.height);
});

test("keeps category labels and bars in the same detail table cell", async ({ page }) => {
  await page.goto("/analytics/sensor-dimensions/by_source_domain");
  const table = page.getByRole("table", { name: "Source domain sensor usage" });
  for (const name of ["Media Player", "Binary Sensor"]) {
    const cell = table.getByRole("rowheader", { name });
    await expect(cell).toBeVisible();
    await expect(cell.getByRole("progressbar", { includeHidden: true })).toBeVisible();
  }
  expect(await table.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
});

test("filters from the drawer and opens a profile", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Filters" }).click();
  await page
    .getByTestId("facet-deviceType")
    .getByRole("checkbox", { name: /Smart Switch/ })
    .click();

  await expect(page).toHaveURL(/deviceType=smart_switch/);

  const drawer = page.getByRole("dialog", { name: "Filters", exact: true });
  await expect(drawer).toBeVisible();
  await drawer.getByRole("button", { name: "Show 1 result", exact: true }).click();
  await expect(drawer).toBeHidden();

  await expect(page.getByText("S31")).toBeVisible();
  await expect(page.getByText("LCA001")).toBeHidden();

  await page.getByText("S31").click();

  await expect(page).toHaveURL("/profiles/sonoff/s31");
});

test("keeps mobile filter controls visible and restores focus when closing", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Filters", exact: true });
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "Filters", exact: true });
  await drawer.getByRole("button", { name: "Advanced filters", exact: true }).click();
  await drawer.getByTestId("facet-dates").scrollIntoViewIfNeeded();
  await expect(drawer.getByRole("button", { name: "Show 4 results" })).toBeInViewport();
  await expect(drawer.getByRole("button", { name: "Close filters" })).toBeInViewport();
  await page.screenshot({ path: "test-results/mobile-filter-drawer.png" });
  await drawer.getByRole("button", { name: "Close filters" }).click();
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("shows the full device identity at 320px and with enlarged text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const manufacturerName = "3A Smart Home";
  const modelId = "LONG-MODEL-IDENTIFIER-12345678901234567890";
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            ...library.manufacturers[0],
            full_name: manufacturerName,
            models: [{ ...library.manufacturers[0].models[0], id: modelId, aliases: [] }],
          },
        ],
      },
    }),
  );
  await page.goto("/about");
  await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
  const list = page.getByTestId("library-card-list");
  const model = list.getByRole("heading", { name: modelId });
  await expect(model).toBeVisible();
  for (const fontSize of ["16px", "32px"]) {
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size;
    }, fontSize);
    for (const element of [model, list.getByText(manufacturerName, { exact: true })]) {
      const dimensions = await element.evaluate((node) => ({
        width: node.clientWidth,
        contentWidth: node.scrollWidth,
        height: node.clientHeight,
        contentHeight: node.scrollHeight,
        overflow: getComputedStyle(node).textOverflow,
      }));
      expect(dimensions.contentWidth).toBeLessThanOrEqual(dimensions.width);
      expect(dimensions.contentHeight).toBeLessThanOrEqual(dimensions.height);
      expect(dimensions.overflow).not.toBe("ellipsis");
    }
    if (fontSize === "16px")
      await page.screenshot({ path: "test-results/mobile-model-identity.png" });
  }
});
