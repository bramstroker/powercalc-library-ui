import { expect, test } from "@playwright/test";

import { library, mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

for (const width of [360, 1280]) {
  test(`explains shared identifiers and standby estimates at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const manufacturer = library.manufacturers[0];
    const first = { ...manufacturer.models[0], gtin: ["8719514291218"] };
    const other = { ...manufacturer.models[1], aliases: [first.id], gtin: first.gtin };
    await page.route("**/library/full", (route) =>
      route.fulfill({ json: { manufacturers: [{ ...manufacturer, models: [first, other] }] } }),
    );
    await page.goto("/about");
    await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
    await expect(page.getByRole("heading", { name: "Find a power profile" })).toBeVisible();
    const search = page.getByRole("textbox", { name: "Search all profiles" });
    await search.fill("LCA001");
    await expect(page.getByText("2 profiles match this identifier.")).toBeVisible();
    await expect(page.getByText("Exact model ID")).toBeVisible();
    await expect(page.getByText("Alias match")).toBeVisible();
    await expect(page.getByText("0.4 W standby (estimated)")).toBeVisible();
    await search.fill("8719514291218");
    await expect(page.getByText("Barcode match")).toHaveCount(2);
    if (width === 1280) {
      await page.getByRole("checkbox", { name: "E27 1" }).click();
      await expect(page.getByText("Barcode match")).toHaveCount(1);
      await expect(page.getByText("2 profiles match this identifier.")).toBeVisible();
      await page.getByRole("link", { name: "Show all matches" }).click();
      await expect(page.getByText("Barcode match")).toHaveCount(2);
    }
    await search.fill("Hue");
    await expect(page.getByText("Barcode match")).toHaveCount(0);
    await expect(page.getByText("2 profiles match this identifier.")).toHaveCount(0);
  });
}

test("renders the library grid with all profiles", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "Profile Library" })).toBeVisible();
  await expect(page.getByText("4 profiles")).toBeVisible();

  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LED1836G9" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeVisible();
});

for (const width of [320, 600, 900, 1280]) {
  test(`links directly from the homepage to the research directory and articles at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const response = await page.goto("/");
    const html = await response!.text();
    const trigger = page.getByRole("button", { name: "Research", exact: true });
    const navigation = page.getByRole("navigation", { name: "Powercalc research" });
    await expect(navigation).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "Find a power profile", level: 1 }),
    ).toBeVisible();

    await expect(page.getByText("LCA001", { exact: true }).first()).toBeVisible();
    await trigger.press("Enter");
    if (width === 320 || width === 1280) {
      await page.screenshot({ path: test.info().outputPath("research.png") });
    }
    await expect(navigation.getByRole("link")).toHaveCount(5);
    const buttonBox = (await trigger.boundingBox())!;
    const panelBox = (await navigation.boundingBox())!;
    expect(panelBox.y).toBeGreaterThanOrEqual(buttonBox.y + buttonBox.height);
    expect(panelBox.x + panelBox.width).toBeCloseTo(buttonBox.x + buttonBox.width, 0);
    for (const path of [
      "/research",
      "/research/smart-bulb-standby-power",
      "/research/smart-plug-standby-power",
      "/research/smart-bulb-rated-vs-measured-power",
      "/research/smart-speaker-standby-power",
    ]) {
      expect(html).toContain(`href="${path}"`);
      await expect(navigation.locator(`a[href="${path}"]`)).toBeInViewport();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.keyboard.press("Tab");
    await expect(navigation.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(navigation).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await navigation.getByRole("link", { name: /Powercalc research/ }).click();
    await expect(page).toHaveURL("/research");
    await expect(page.getByRole("article")).toHaveCount(4);
  });
}

test("opens aliases by mouse and keyboard without navigating the grid row", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("grid").getByRole("button", { name: "+1 more" });
  for (const key of ["click", "Enter", "Space"]) {
    if (key === "click") await button.click();
    else await button.press(key);
    const dialog = page.getByRole("dialog", { name: "aliases" });
    await expect(dialog).toContainText("LWB014");
    await expect(page).toHaveURL("/");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  }
});

test("keeps the desktop footer at the viewport boundary", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  const layout = await page.evaluate(() => {
    const footer = document.querySelector("footer");
    return {
      scrollY: window.scrollY,
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: document.documentElement.clientHeight,
      footerBottom: footer?.getBoundingClientRect().bottom,
    };
  });

  expect(layout).toMatchObject({
    scrollY: 0,
    scrollHeight: layout.viewportHeight,
    footerBottom: layout.viewportHeight,
  });
});

test("publishes the library dataset and catalog as structured data", async ({ page }) => {
  await page.goto("/");

  const structuredData = await page
    .locator('script[type="application/ld+json"]')
    .evaluate((element) => JSON.parse(element.textContent ?? ""));

  expect(structuredData["@graph"].map((item: { "@type": string }) => item["@type"])).toEqual([
    "DataCatalog",
    "Dataset",
  ]);
  expect(structuredData["@graph"][1]).toMatchObject({
    license: "https://creativecommons.org/licenses/by/4.0/",
    isAccessibleForFree: true,
    distribution: { "@type": "DataDownload", encodingFormat: "application/json" },
  });
});

test("uses a sequential heading hierarchy for the library and filters", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Find a power profile", level: 1 }),
  ).toBeAttached();
  await expect(page.getByRole("heading", { name: "Filters", level: 2 })).toBeVisible();
  await expect(
    page.getByTestId("facet-deviceType").getByRole("heading", { name: "Device type", level: 3 }),
  ).toBeVisible();
});

test("filters the grid with the global search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();

  await page.getByRole("textbox", { name: "Search all profiles", exact: true }).fill("TRADFRI");

  await expect(page.getByRole("gridcell", { name: "LED1836G9" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeHidden();
  await expect(page).toHaveURL(/q=TRADFRI/);
});

test("searches profile metadata and tolerates a typo", async ({ page }) => {
  await page.goto("/");

  const search = page.getByRole("textbox", { name: "Search all profiles", exact: true });
  await search.fill("signfy zigbee");

  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCT010" })).toBeHidden();
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeHidden();
});

test("applies a manufacturer filter from the URL query string", async ({ page }) => {
  await page.goto("/?manufacturer=IKEA");

  await expect(page.getByRole("gridcell", { name: "LED1836G9" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeHidden();
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeHidden();

  // The panel reflects the deep link.
  await expect(
    page.getByTestId("facet-manufacturer").getByRole("checkbox", { name: /IKEA/ }),
  ).toBeChecked();
});

test("pushes a filter chosen in the UI back into the URL", async ({ page }) => {
  await page.goto("/");

  await page
    .getByTestId("facet-deviceType")
    .getByRole("checkbox", { name: /Smart Switch/ })
    .click();

  await expect(page).toHaveURL(/deviceType=smart_switch/);
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeHidden();
});

test("combines multiple values within a single facet", async ({ page }) => {
  await page.goto("/");

  const deviceType = page.getByTestId("facet-deviceType");
  await deviceType.getByRole("checkbox", { name: /^Light/ }).click();
  await deviceType.getByRole("checkbox", { name: /Smart Switch/ }).click();

  await expect(page).toHaveURL(/deviceType=light%2Csmart_switch/);
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeVisible();
});

test("clears every active filter at once", async ({ page }) => {
  await page.goto("/?deviceType=light&manufacturer=IKEA");

  await expect(page.getByRole("gridcell", { name: "LED1836G9" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeHidden();

  await page.getByTestId("active-filter-chips").getByRole("button", { name: "Clear all" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeVisible();
});

test("removes a single filter through its chip", async ({ page }) => {
  await page.goto("/?deviceType=light&manufacturer=IKEA");

  await page
    .getByTestId("active-filter-chips")
    .getByRole("button", { name: "Manufacturer: IKEA" })
    .getByTestId("CancelIcon")
    .click();

  await expect(page).toHaveURL("/?deviceType=light");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
});

test("does not offer light requests for other or mixed device types", async ({ page }) => {
  for (const types of ["fan", "light,fan"]) {
    await page.goto(`/?q=not-a-real-device&deviceType=${types}`);
    const emptyState = page.getByTestId("library-empty-state");
    await expect(emptyState.getByRole("link", { name: "Measure and contribute" })).toBeVisible();
    await expect(emptyState.locator('a[href*="request-light-models"]')).toHaveCount(0);
    await expect(emptyState.getByText(/Community requests/)).toHaveCount(0);
  }
});

test("offers recovery actions when no profiles match", async ({ page }) => {
  await page.goto("/?q=not-a-real-device&deviceType=light&manufacturer=Signify");

  const emptyState = page.getByTestId("library-empty-state");
  await expect(emptyState.getByRole("heading", { name: "No matching profiles" })).toBeVisible();
  await expect(emptyState.getByText(/exact model ID, a model alias, or the barcode/)).toBeVisible();
  await expect(emptyState.getByRole("link", { name: "Measure and contribute" })).toHaveAttribute(
    "href",
    "https://docs.powercalc.nl/contributing/",
  );
  await expect(emptyState.getByRole("link", { name: "Request a light profile" })).toHaveAttribute(
    "href",
    "https://github.com/bramstroker/homeassistant-powercalc/discussions/categories/request-light-models",
  );
  await expect(
    emptyState.getByText(/another owner having the exact same physical model/),
  ).toBeVisible();

  await expect(emptyState.getByRole("button", { name: "Search without manufacturer" })).toHaveCount(
    0,
  );
  await emptyState.getByRole("button", { name: "Clear all", exact: true }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
});

test("matches the retail brand and combines socket, mains voltage and light output", async ({
  page,
}) => {
  await page.goto("/");
  const facet = page.getByTestId("facet-manufacturer");
  await facet.getByPlaceholder("Search manufacturer").fill("Philips Hue");
  await expect(facet.getByRole("checkbox")).toHaveCount(1);
  const signify = facet.getByRole("checkbox", { name: /Signify/ });
  await signify.click();
  await expect(signify).toBeChecked();
  await expect(page).toHaveURL(/manufacturer=Signify/);
  await page.getByRole("textbox", { name: "Search all profiles" }).fill("Hue E27 230 V 806lm");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCT010" })).toHaveCount(0);
  await expect(page).toHaveURL(/806lm/);
});

test("focuses the search box with the / shortcut", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();

  await page.keyboard.press("/");
  await expect(
    page.getByRole("textbox", { name: "Search all profiles", exact: true }),
  ).toBeFocused();

  // The shortcut must not fire while another field is being typed into.
  const facetSearch = page
    .getByTestId("facet-manufacturer")
    .getByPlaceholder("Search manufacturer");
  await facetSearch.fill("a/b");

  await expect(facetSearch).toHaveValue("a/b");
  await expect(facetSearch).toBeFocused();
});

test("collapses a facet from the keyboard", async ({ page }) => {
  await page.goto("/");

  const header = page.getByTestId("facet-deviceType").getByRole("button", { name: /Device type/ });

  await expect(header).toHaveAttribute("aria-expanded", "true");
  await header.focus();
  await page.keyboard.press("Enter");

  await expect(header).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByTestId("facet-deviceType").getByRole("checkbox")).toHaveCount(0);
});

test("filters on the LUT quality band", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Advanced filters", exact: true }).click();

  const qualityBand = page.getByTestId("facet-qualityBand");
  await qualityBand.getByRole("checkbox", { name: /Poor/ }).click();

  await expect(page).toHaveURL(/qualityBand=Poor/);
  await expect(page.getByRole("gridcell", { name: "LCT010" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeHidden();
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeHidden();
});

test("groups profiles without a LUT under the not applicable band", async ({ page }) => {
  await page.goto("/?qualityBand=Not+applicable");

  await expect(page.getByRole("gridcell", { name: "S31" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeHidden();
});

test("opens a profile when its row is clicked", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("gridcell", { name: "LCA001" }).click();

  await expect(page).toHaveURL("/profiles/signify/lca001");
  await expect(
    page.getByRole("heading", { name: "Philips Hue White and Color Ambiance A60" }),
  ).toBeVisible();
});

test("filters on any socket a light takes", async ({ page }) => {
  await page.goto("/");

  const socket = page.getByTestId("facet-socket");
  await expect(socket.getByRole("checkbox", { name: /E26/ })).toBeVisible();
  await expect(socket.getByRole("checkbox", { name: /E27/ })).toBeVisible();

  await socket.getByRole("checkbox", { name: /E27/ }).click();

  await expect(page).toHaveURL(/socket=E27/);
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "S31" })).toBeHidden();
});

test("offers a checkbox for every facet the filters define", async ({ page }) => {
  await page.goto("/");

  // A facet missing here is filterable through the URL but invisible in the panel.
  for (const facet of ["deviceType", "colorMode", "socket", "formFactor", "connectivity"]) {
    await expect(page.getByTestId(`facet-${facet}`)).toBeVisible();
  }
});

test("keeps the filter panel header still when a filter is picked", async ({ page }) => {
  await page.goto("/");

  const title = page.getByTestId("filter-panel").getByText("Filters", { exact: true });
  const before = await title.boundingBox();

  await page
    .getByTestId("facet-deviceType")
    .getByRole("checkbox", { name: /^Light/ })
    .click();
  await expect(
    page.getByTestId("filter-panel").getByRole("button", { name: "Clear all" }),
  ).toBeVisible();

  // "Clear all" is a hair taller than the icon button beside it, so mounting it on the first
  // filter used to grow the header and shift the title under the pointer.
  expect((await title.boundingBox())?.y).toBe(before?.y);
});

test("keeps the title and Research in place as desktop filter chips appear and disappear", async ({
  page,
}) => {
  await page.goto("/");
  const brands = page.getByTestId("facet-manufacturer");
  await expect(brands).toBeVisible();
  const title = page.getByRole("heading", { name: "Find a power profile", level: 1 });
  const research = page.getByRole("button", { name: "Research", exact: true });
  const positions = () => Promise.all([title.boundingBox(), research.boundingBox()]);
  const initial = await positions();
  for (const brand of ["Signify", "IKEA"]) {
    const checkbox = brands.getByRole("checkbox", { name: new RegExp("^" + brand) });
    await checkbox.click();
    await expect(checkbox).toBeChecked();
    await expect(page.getByTestId("active-filter-chips")).toContainText(brand);
    expect(await positions()).toEqual(initial);
  }
  await page.getByTestId("active-filter-chips").getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByTestId("active-filter-chips")).toHaveCount(0);
  expect(await positions()).toEqual(initial);
});

test("collapses the contributor picker, a slider and the date field too", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Advanced filters", exact: true }).click();

  for (const [testId, name] of [
    ["facet-author", /Contributor/],
    ["facet-standbyPower", /Standby power/],
    ["facet-dates", /Added/],
  ] as const) {
    const section = page.getByTestId(testId);
    const header = section.getByRole("button", { name });

    await expect(header).toHaveAttribute("aria-expanded", "true");
    await header.click();
    await expect(header).toHaveAttribute("aria-expanded", "false");
  }

  await expect(page.getByLabel("Search contributors")).toBeHidden();
  await expect(page.getByLabel("Created after")).toBeHidden();
});

test("folds every section away and back with one control", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Advanced filters", exact: true }).click();

  const headers = page.getByTestId("filter-panel").getByRole("button", { expanded: true });
  const openBefore = await headers.count();
  expect(openBefore).toBeGreaterThan(3);

  await page.getByRole("button", { name: "Collapse all sections" }).click();

  await expect(
    page.getByTestId("filter-panel").getByRole("button", { expanded: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("checkbox")).toHaveCount(0);

  await page.getByRole("button", { name: "Expand all sections" }).click();

  await expect(
    page.getByTestId("filter-panel").getByRole("button", { expanded: true }),
  ).toHaveCount(openBefore);
});

test("keeps a collapsed section showing what it is doing", async ({ page }) => {
  await page.goto("/");

  const deviceType = page.getByTestId("facet-deviceType");
  await deviceType.getByRole("checkbox", { name: /^Light/ }).click();
  await deviceType.getByRole("button", { name: /Device type/ }).click();

  // The count lives in the header, so a collapsed panel still says a filter is on.
  const header = deviceType.getByRole("button", { name: /Device type/ });
  await expect(header).toHaveAttribute("aria-expanded", "false");
  await expect(header.getByText("1", { exact: true })).toBeVisible();
});

test("restores the result size and sorting after a profile visit", async ({ page }) => {
  await page.goto("/?pageSize=50&sort=modelId&direction=desc");
  await expect(page.getByRole("columnheader", { name: /Model/ })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
  await expect(page.getByRole("combobox", { name: "Rows per page:" })).toHaveText("50");
  await page.getByRole("link", { name: "LCA001", exact: true }).click();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(page).toHaveURL("/?pageSize=50&sort=modelId&direction=desc");
  await expect(page.getByRole("columnheader", { name: /Model/ })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
  await expect(page.getByRole("combobox", { name: "Rows per page:" })).toHaveText("50");
});

test("prioritizes device filters and keeps technical filters in an advanced group", async ({
  page,
}) => {
  await page.goto("/");
  const panel = page.getByTestId("filter-panel");
  await expect(panel.getByRole("heading", { level: 3 }).first()).toHaveText("Manufacturer");
  await expect(
    panel.getByRole("button", { name: "Advanced filters", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await expect(panel.getByTestId("facet-measureDevice")).toBeHidden();
  await expect(panel.getByRole("checkbox", { name: /Color temperature/ })).toBeVisible();
  await panel.getByRole("checkbox", { name: /Smart Switch/ }).click();
  await expect(page).toHaveURL(/deviceType=smart_switch/);
  await expect(page.getByTestId("active-filter-chips")).toContainText("Device type: Smart Switch");
  await expect(panel.getByTestId("facet-lumens")).toBeHidden();
  await panel.getByRole("button", { name: "Advanced filters", exact: true }).click();
  await expect(panel.getByRole("checkbox", { name: /Fixed power/ })).toBeVisible();
});

test("reveals active advanced filters in shared URLs", async ({ page }) => {
  await page.goto("/?calculationStrategy=lut");
  await expect(
    page.getByRole("button", { name: "Advanced filters (1)", exact: true }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("checkbox", { name: /Lookup table/ })).toBeChecked();
});

test("explains profile search and provides model identification help", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Find a power profile", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Search tips and model number help" }).click();
  await expect(page.getByText(/Search by brand, model, product name or barcode/)).toBeVisible();
  await expect(page.getByText("Where can I find the model number?", { exact: true })).toBeVisible();
  await expect(page.getByText(/Check the label on your device/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Check the label on your device/)).toBeHidden();
  await page.screenshot({ path: "test-results/library-introduction.png" });
});

for (const width of [1280, 320]) {
  test(`recovers from an empty search while preserving filters at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/?q=not-a-real-device&manufacturer=Signify");
    const emptyState = page.getByTestId("library-empty-state");
    const clearSearch = emptyState.getByRole("button", {
      name: "Clear search (2 profiles)",
    });
    await expect(clearSearch).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear all" })).toHaveCount(1);
    await clearSearch.click();
    await expect(page).toHaveURL("/?manufacturer=Signify");
    await expect(emptyState).toBeHidden();

    await page.goto(
      "/?q=LCA001&manufacturer=IKEA&deviceType=light&sort=modelId&direction=desc&page=2&pageSize=50",
    );
    await emptyState.getByRole("button", { name: "Show 1 match outside IKEA" }).click();
    await expect(page).toHaveURL(
      "/?deviceType=light&q=LCA001&pageSize=50&sort=modelId&direction=desc",
    );
    await expect(emptyState).toBeHidden();
    await expect(page.getByText("LCA001", { exact: true }).first()).toBeVisible();

    await page.goto("/?manufacturer=Signify&deviceType=smart_switch");
    await expect(clearSearch).toHaveCount(0);
    await emptyState.getByRole("button", { name: "Clear all" }).click();
    await expect(page).toHaveURL("/");
    await expect(emptyState).toBeHidden();

    await page.goto("/?q=not-a-real-device&deviceType=fan&createdAfter=2099-01-01");
    await emptyState.getByRole("button", { name: "Show all profiles" }).click();
    await expect(page).toHaveURL("/");
    await expect(emptyState).toBeHidden();
  });
}

test("fits the main columns beside the filters and preserves an explicit column choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  const grid = page.getByRole("grid");
  const aliases = grid.getByRole("columnheader", { name: "Aliases" });
  const deviceType = grid.getByRole("columnheader", { name: "Device type" });
  const connectivity = grid.getByRole("columnheader", { name: "Connectivity" });
  await expect(connectivity).toBeInViewport({ ratio: 1 });
  await expect(deviceType).toBeVisible();
  await expect(aliases).toBeHidden();
  await page.getByRole("button", { name: "Hide filters" }).click();
  await expect(aliases).toBeVisible();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await expect(aliases).toBeHidden();
  await page.getByRole("button", { name: "Show/hide columns" }).click();
  await page.getByRole("checkbox", { name: "Aliases" }).check();
  await page.keyboard.press("Escape");
  await expect(aliases).toBeVisible();
  await page.reload();
  await expect(aliases).toBeVisible();
});

test("restores automatic columns when more space becomes available", async ({ page }) => {
  await page.goto("/");
  const grid = page.getByRole("grid");
  for (const width of [900, 1024, 1280]) {
    await page.setViewportSize({ width, height: 768 });
    await expect(grid.getByRole("columnheader", { name: "Connectivity" })).toBeInViewport({
      ratio: 1,
    });
    await expect(grid.getByRole("columnheader", { name: "Aliases" })).toHaveCount(
      width === 1280 ? 1 : 0,
    );
    await expect(grid.getByRole("columnheader", { name: "Device type" })).toHaveCount(
      width === 900 ? 0 : 1,
    );
    expect(
      await page.getByRole("contentinfo").evaluate((el) => el.getBoundingClientRect().height),
    ).toBeLessThanOrEqual(56);
  }
});

for (const width of [320, 1024]) {
  test(`keeps a single result free of duplicate controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    await page.goto("/?q=LCA001");
    await expect(page.getByRole("status").filter({ hasText: /1 of 4/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /LCA001/ }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Go to next page" })).toHaveCount(0);
    await expect(page.getByTestId("active-filter-chips")).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Sort profiles by" })).toHaveCount(0);
  });

  test(`keeps all footer destinations accessible by keyboard at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    await page.goto("/");
    const footer = page.getByRole("navigation", { name: "Footer navigation" });
    const more = footer.getByRole("button", { name: "More links" });
    const browse = footer.getByRole("link", { name: "Browse profiles" });
    await expect(footer.getByRole("link")).toHaveCount(5);
    await more.press("Enter");
    await expect(footer.getByRole("link")).toHaveCount(13);
    await expect(browse).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Tab");
    await expect(browse).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(more).toBeFocused();
    await more.press("Enter");
    await footer.getByRole("link", { name: "Developers" }).press("Enter");
    await expect(page).toHaveURL("/developers");
    await expect(browse).toBeHidden();
  });
}

test("combines discovery, integration and standby filters in shareable URLs", async ({ page }) => {
  await page.goto("/");
  await page
    .getByTestId("facet-discovery")
    .getByRole("checkbox", { name: /Automatic 3/ })
    .click();
  await page.getByRole("button", { name: "Advanced filters", exact: true }).click();
  await page.getByTestId("facet-integration").getByRole("checkbox", { name: /hue/ }).click();
  await page
    .getByTestId("facet-standbySource")
    .getByRole("checkbox", { name: /^Estimated/ })
    .click();
  await expect(page).toHaveURL("/?discovery=automatic&integration=hue&standbySource=estimated");
  await page.reload();
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "LCT010" })).toHaveCount(0);
  await expect(
    page.getByTestId("facet-integration").getByRole("checkbox", { name: /hue/ }),
  ).toBeChecked();
});

test("keeps unknown built-in monitoring out of both yes and no", async ({ page }) => {
  const manufacturer = library.manufacturers[2];
  const base = manufacturer.models[0];
  const models = [
    base,
    { ...base, id: "S32", device_specs: { power_monitoring: true } },
    { ...base, id: "S33", device_specs: { power_monitoring: false } },
  ];
  await page.route("**/library/full", (route) =>
    route.fulfill({ json: { manufacturers: [{ ...manufacturer, models }] } }),
  );
  await page.goto("/about");
  await page.getByRole("banner").getByRole("link", { name: "Powercalc Profile Library" }).click();
  const monitoring = page.getByTestId("facet-powerMonitoring");
  await monitoring.getByRole("checkbox", { name: "No 1" }).click();
  await expect(page).toHaveURL("/?powerMonitoring=no");
  await expect(page.getByRole("gridcell", { name: "S33" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "S32" })).toHaveCount(0);
  await monitoring.getByRole("checkbox", { name: "Yes 1" }).click();
  await expect(page.getByRole("gridcell", { name: "S32" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "S31" })).toHaveCount(0);
});
