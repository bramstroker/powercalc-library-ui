import { expect, test } from "@playwright/test";

import { E2E_API_BASE_URL, mockApi } from "./fixtures/api";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("prepares profile feedback without sharing local settings", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/profiles/signify/lca001?hours=5&price=0.37");
  const report = page.getByRole("button", { name: "Report a profile issue" });
  await report.click();
  const dialog = page.getByRole("dialog", { name: "Report a profile issue" });
  const topic = dialog.getByRole("combobox", { name: "Topic" });
  await topic.selectOption({ label: "Missing model alias" });
  const details = dialog.getByRole("textbox", { name: "Profile details" });
  await expect(details).toHaveValue(
    /https:\/\/library\.powercalc\.nl\/profiles\/signify\/lca001\n/,
  );
  await expect(details).toHaveValue(/0\.4 W \(estimated\)/);
  const link = dialog.getByRole("link", { name: "Continue on GitHub" });
  await expect(link).toHaveAttribute(
    "href",
    "https://github.com/bramstroker/homeassistant-powercalc/issues/new?template=bug.yml&title=Signify+LCA001+%C2%B7+Missing+model+alias",
  );
  await topic.selectOption({ label: "Share new measurements" });
  await expect(dialog.getByRole("link", { name: "Open discussions" })).toHaveAttribute(
    "href",
    "https://github.com/bramstroker/homeassistant-powercalc/discussions/categories/finished-measurements",
  );
  await page.keyboard.press("Escape");
  await expect(report).toBeFocused();
});

test("shows the profile details for a deep linked profile", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await expect(page.getByRole("link", { name: /CC BY 4.0 and attribution/ })).toHaveAttribute(
    "href",
    "/about#license-heading",
  );
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Philips Hue White and Color Ambiance A60" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("LCA001");
  await page.getByRole("button", { name: "Use in Home Assistant" }).click();
  const install = page.getByRole("link", { name: "Install Powercalc" });
  await expect(install).toBeVisible();
  await expect(install).toHaveAttribute(
    "href",
    "https://my.home-assistant.io/redirect/marketplace_repository/?owner=bramstroker&repository=homeassistant-powercalc&category=integration",
  );
  await page.getByRole("button", { name: "Close setup" }).click();
  await expect(page.getByRole("link", { name: "Support Powercalc" })).toHaveAttribute(
    "href",
    "https://buymeacoffee.com/bramski",
  );
  await expect(page).toHaveTitle(
    "Philips Hue White and Color Ambiance A60 (LCA001) power consumption · Powercalc",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://library.powercalc.nl/assets/social-cards/profiles/signify/lca001.png",
  );
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
    "content",
    "Signify Hue White and Color Ambiance A60 (LCA001) power profile · Light · 0.4 W standby and 9 W maximum",
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://library.powercalc.nl/assets/social-cards/profiles/signify/lca001.png",
  );
  await expect(page.getByText("Shelly Plug S", { exact: true })).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /0\.4 W in standby.*a maximum of 9 W/,
  );
  await expect(page.getByRole("region", { name: "Measurement", exact: true })).toContainText(
    "Measured with the powercalc measure tool",
  );
  const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(breadcrumb.getByRole("link")).toHaveText(["Home", "Manufacturers", "Signify"]);
  await expect(breadcrumb.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
  await expect(breadcrumb.getByText("LCA001", { exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(breadcrumb.getByRole("link", { name: "Signify", exact: true })).toHaveAttribute(
    "href",
    "/manufacturers/signify",
  );

  // The route module's `meta` export renders this; there is exactly one JSON-LD block per page.
  const structuredData = await page
    .locator('script[type="application/ld+json"]')
    .evaluate((element) => JSON.parse(element.textContent ?? ""));
  expect(structuredData["@graph"].map((item: { "@type": string }) => item["@type"])).toEqual([
    "BreadcrumbList",
    "Dataset",
  ]);
  expect(structuredData["@graph"][1]).toMatchObject({
    name: "Signify LCA001 power profile",
    url: "https://library.powercalc.nl/profiles/signify/lca001",
    license: "https://creativecommons.org/licenses/by/4.0/",
    creditText: "Powercalc and its contributors",
    isAccessibleForFree: true,
    publisher: { "@type": "Organization", name: "Powercalc" },
    isPartOf: "https://library.powercalc.nl/#dataset",
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: E2E_API_BASE_URL + "/profile/signify/LCA001",
      },
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: E2E_API_BASE_URL + "/devices/signify/LCA001",
      },
    ],
  });
});

test("updates the Device API link across profile navigation without fetching it", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().startsWith(E2E_API_BASE_URL + "/devices/")) requests.push(request.url());
  });
  const alternate = page.locator('head link[rel="alternate"][type="application/json"]');
  const link = page.getByRole("link", { name: /Device API .*JSON/ });
  await page.goto("/profiles/signify/lca001?variant=night");
  const url = E2E_API_BASE_URL + "/devices/signify/LCA001";
  await expect(alternate).toHaveAttribute("href", url);
  await expect(link).toHaveAttribute("href", url);
  await page.getByRole("tab", { name: "Measurement details" }).click();
  await expect(alternate).toHaveAttribute("href", url);

  await page.getByRole("link", { name: "View all Signify profiles" }).click();
  await expect(page).toHaveURL("/manufacturers/signify");
  await expect(alternate).toHaveCount(0);
  await page.getByRole("link", { name: /LCT010/ }).click();
  const next = E2E_API_BASE_URL + "/devices/signify/LCT010";
  await expect(alternate).toHaveAttribute("href", next);
  await expect(link).toHaveAttribute("href", next);
  expect(requests).toEqual([]);
});

test("shares the graph file list and loads JSON only on demand", async ({ page }) => {
  let profileJsonRequests = 0;
  let downloadRequests = 0;

  page.on("request", (request) => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.startsWith("/profile/")) profileJsonRequests += 1;
    if (pathname.startsWith("/download/")) downloadRequests += 1;
  });

  await page.goto("/profiles/signify/LCA001");

  expect(profileJsonRequests).toBe(0);
  await expect.poll(() => downloadRequests).toBe(1);

  await page.getByRole("tab", { name: "JSON" }).click();
  await expect(page.getByRole("tabpanel").getByText(/"calculation_strategy": "lut"/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Try a device API request" })).toHaveAttribute(
    "href",
    "/developers#api-examples",
  );
  expect(profileJsonRequests).toBe(1);
  await expect.poll(() => downloadRequests).toBe(1);

  await page.getByRole("tab", { name: "Graphs" }).click();
  await expect(page.getByText("No graphs are available for this profile.")).toBeVisible();
  expect(downloadRequests).toBe(1);
});

test("takes a mobile reader from the raw profile to the interactive API examples", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/profiles/signify/lca001?tab=json");
  await page.getByRole("link", { name: "Try a device API request" }).click();
  await expect(page).toHaveURL("/developers#api-examples");
  await expect(page.getByRole("heading", { name: "Try a request" })).toBeInViewport();
});

test("shows the usage stats loaded from the analytics endpoint", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  const usage = page.getByRole("region", { name: "Community usage" });
  await expect(usage).toContainText("480 installations");
  await expect(usage).toContainText("12.5% of 3,840 opted-in installations");
  await usage.getByRole("button", { name: /How to opt in/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Enable anonymous analytics");
  await expect(page.getByRole("link", { name: /See what is shared/ })).toHaveAttribute(
    "href",
    "https://docs.powercalc.nl/misc/analytics/",
  );
});

test("uses a readable device type and a clear empty usage state", async ({ page }) => {
  await page.goto("/profiles/sonoff/S31");

  // Summary values are not repeated in the attributes tab, and the raw identifier never surfaces.
  const deviceType = page.getByText("Smart Switch", { exact: true });
  await expect(deviceType).toHaveCount(1);
  await expect(deviceType).not.toHaveRole("heading");
  await expect(page.getByText("smart_switch", { exact: true })).toHaveCount(0);
  const usage = page.getByText("No opted-in usage yet");
  await expect(usage).toBeVisible();
  await expect(usage).not.toHaveRole("heading");
  await expect(page.getByRole("progressbar")).toBeHidden();
  await page
    .getByTestId("profile-setup")
    .getByRole("button", { name: "Use in Home Assistant" })
    .click();
  await expect(
    page.getByText("Powercalc can discover this model automatically (by entity)."),
  ).toBeVisible();
});

test("shows the LUT quality with its per color mode breakdown", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  await expect(page.getByText("96.1 · Excellent")).toBeVisible();
  await expect(page.getByText("brightness 97.9 · color temp 96.1")).toBeVisible();
  const quality = page.getByTestId("profile-attribute").filter({ hasText: "LUT curve quality" });
  await expect(quality).toContainText(
    "Curve smoothness on a 0–100 scale. This is not an accuracy percentage.",
  );
  await quality.getByRole("link", { name: "How this score works" }).click();
  await expect(page).toHaveURL("/measurement-quality#quality-bands-heading");
  await expect(page.getByRole("heading", { name: "LUT quality bands" })).toBeVisible();
});

test("omits the LUT quality for a profile without measured curves", async ({ page }) => {
  await page.goto("/profiles/sonoff/S31");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  await expect(
    page
      .getByText("Shelly Plug S", { exact: true })
      .or(page.getByText("Zhurui PR10", { exact: true })),
  ).toBeVisible();
  await expect(page.getByText("LUT curve quality")).toBeHidden();
  await expect(page.getByRole("link", { name: "How this score works" })).toBeHidden();
});

test("does not show graphs for a fixed profile", async ({ page }) => {
  await page.goto("/profiles/sonoff/S31");

  await expect(page.getByRole("tab", { name: "Graphs" })).toBeHidden();
});

test("shows the voltage range the profile was measured at", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  await expect(page.getByText("224.2 – 229.3 V")).toBeVisible();
});

test("omits the voltage range for a profile that did not record it", async ({ page }) => {
  await page.goto("/profiles/sonoff/S31");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  await expect(page.getByText("Voltage range")).toBeHidden();
});

test("navigates back to the library", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Home" })
    .click();

  await expect(page).toHaveURL("/");
  await expect(page.getByText("4 profiles")).toBeVisible();
});

test("preserves the filtered library URL when navigating back to results", async ({ page }) => {
  await page.goto("/?q=LCA001&manufacturer=Signify");
  await page.getByRole("link", { name: "LCA001", exact: true }).click();

  for (const name of ["JSON", "Graphs", "Measurement details"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("link", { name: "Back to results" })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Home" }),
    ).toHaveAttribute("href", "/");
  }

  await page.getByRole("link", { name: "Back to results" }).click();

  await expect(page).toHaveURL("/?q=LCA001&manufacturer=Signify");
  await expect(page.getByRole("gridcell", { name: "LCA001" })).toBeVisible();
});

test("links attributes to their relevant library pages", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  // The link keeps its own accessible name; the tooltip only describes it. Scope it to the
  // attributes because the heading links to the same manufacturer page.
  const manufacturer = page
    .getByTestId("profile-attribute")
    .getByRole("link", { name: "Signify", exact: true });
  await expect(manufacturer).toBeVisible();

  await manufacturer.click();

  await expect(page).toHaveURL("/manufacturers/signify");
  await expect(page.getByRole("heading", { name: "Signify", level: 1 })).toBeVisible();
});

test("stacks color modes and measurement settings for easier scanning", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  const colorModeLinks = page
    .getByTestId("profile-attribute")
    .filter({ hasText: "Color modes" })
    .getByRole("link");
  await expect(colorModeLinks).toHaveCount(3);
  const colorModeBoxes = await colorModeLinks.evaluateAll((links) =>
    links.map((link) => link.getBoundingClientRect().top),
  );
  expect(colorModeBoxes).toHaveLength(3);
  expect(new Set(colorModeBoxes).size).toBe(3);

  const settings = page.getByText("Measurement settings (2)");
  await expect(page.getByTestId("measure-setting").first()).toBeHidden();
  await settings.click();
  await expect(page.getByTestId("measure-setting").first()).toBeVisible();
  const settingTops = await page
    .getByTestId("measure-setting")
    .evaluateAll((settings) => settings.map((setting) => setting.getBoundingClientRect().top));
  expect(settingTops).toHaveLength(2);
  expect(new Set(settingTops).size).toBe(2);
});

test("keeps long alias lists compact and reveals the full list on demand", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  const aliases = page.getByTestId("profile-attribute").filter({ hasText: "Aliases" });
  await expect(aliases.getByText("LWB010")).toBeVisible();
  await expect(aliases.getByText("+1 more")).toBeVisible();
  await expect(page.getByText("LWB014")).toBeHidden();

  const moreAliases = aliases.getByRole("button", { name: "+1 more" });
  await expect(moreAliases).toHaveAccessibleDescription("View all 2 aliases");
  await moreAliases.click();

  await expect(page.getByText("Aliases (2)")).toBeVisible();
  await expect(page.getByText("LWB014")).toBeVisible();
});

test("keeps barcode lists compact and reveals the full list on demand", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  const barcodes = page.getByTestId("profile-attribute").filter({ hasText: "Barcode" });
  await expect(barcodes.getByText("8719514291218")).toBeVisible();
  await expect(barcodes.getByText("+1 more")).toBeVisible();
  await expect(page.getByText("8719514291225")).toBeHidden();

  const moreBarcodes = barcodes.getByRole("button", { name: "+1 more" });
  await expect(moreBarcodes).toHaveAccessibleDescription("View all 2 barcodes");
  await moreBarcodes.click();

  await expect(page.getByText("Barcodes (2)")).toBeVisible();
  await expect(page.getByText("8719514291225")).toBeVisible();
});

test("top-aligns attribute labels and values in a consistent text column", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  const firstAttribute = page.getByTestId("profile-attribute").first();
  await expect(firstAttribute).toBeVisible();
  const label = await firstAttribute.locator("dt span").boundingBox();
  const value = await firstAttribute.locator("dd").boundingBox();

  expect(label).not.toBeNull();
  expect(value).not.toBeNull();
  expect(Math.abs(label!.x - value!.x)).toBeLessThan(1);

  const measurementSection = page
    .getByRole("heading", { name: "Measurement", level: 2 })
    .locator("xpath=..");
  const valueTops = await measurementSection
    .locator("dd")
    .evaluateAll((values) => values.slice(0, 4).map((item) => item.getBoundingClientRect().top));
  expect(Math.max(...valueTops) - Math.min(...valueTops)).toBeLessThan(1);
});

test("offers manual setup for a profile discovered by entity", async ({ page }) => {
  await page.goto("/profiles/sonoff/S31");

  const setup = page.getByTestId("setup-instructions");

  await expect(setup.getByText(/Look for a discovery prompt/)).toHaveCount(0);
  await page.getByRole("button", { name: "Use in Home Assistant" }).click();
  await expect(setup.getByText(/Look for a discovery prompt/)).toBeVisible();
  await setup.getByText("Set up manually instead").click();

  // The GUI path is what the Powercalc docs recommend, so it leads.
  await expect(setup.getByRole("link", { name: "Open in Home Assistant" })).toHaveAttribute(
    "href",
    "https://my.home-assistant.io/redirect/config_flow_start/?domain=powercalc",
  );
  await expect(setup.getByText("Virtual power (library)")).toBeVisible();

  await setup.getByText("Or configure with YAML").click();

  await expect(setup.getByText("switch.my_switch", { exact: true })).toBeVisible();
  await expect(setup.locator("pre")).toContainText("entity_id: switch.my_switch");
  await expect(setup.getByText('manufacturer: "sonoff"')).toBeVisible();
  await expect(setup.getByText('model: "S31"')).toBeVisible();

  await page.getByRole("button", { name: "Close setup" }).click();
  await expect(setup.getByText('model: "S31"')).toBeHidden();
  await page.getByRole("button", { name: "Use in Home Assistant" }).click();
  await expect(setup.getByText('model: "S31"')).toBeVisible();
});

test("offers setup for profiles discovered by device", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  await expect(page.getByText("Automatic, by device")).toBeVisible();
  const setup = page.getByTestId("setup-instructions");
  await page.getByRole("button", { name: "Use in Home Assistant" }).click();
  await expect(
    setup.getByText(/Powercalc can discover this model automatically \(by device\)/),
  ).toBeVisible();
  await setup.getByText("Set up manually instead").click();
  await expect(setup.getByRole("link", { name: "Open in Home Assistant" })).toBeVisible();
});

test("offers setup for manual-only profiles", async ({ page }) => {
  await page.goto("/profiles/signify/LCT010");

  await expect(page.getByText("Not available (manual setup only)")).toBeVisible();
  const setup = page.getByTestId("setup-instructions");
  await page.getByRole("button", { name: "Use in Home Assistant" }).click();
  await expect(setup.getByText(/Automatic discovery is not available/)).toBeVisible();
  await expect(setup.getByRole("heading", { name: "Profile compatibility" })).toHaveCount(0);
  await expect(setup.getByRole("link", { name: "Open in Home Assistant" })).toBeVisible();
  await setup.getByText("Or configure with YAML").click();
  await expect(setup.getByText("light.my_light", { exact: true })).toBeVisible();
  await expect(setup.locator("pre")).toContainText("entity_id: light.my_light");
  await expect(setup.getByText('manufacturer: "signify"')).toBeVisible();
  await expect(setup.getByText('model: "LCT010"')).toBeVisible();
});

test("shows the fields the API publishes beyond the basics", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  await page.getByText("Measurement settings (2)").click();
  await expect(page.getByTestId("measure-setting")).toHaveText([
    "SAMPLE_COUNT: 2",
    "SLEEP_TIME: 3",
  ]);
  await expect(page.getByText("ESPHome 2026.4.2")).toBeVisible();
  await expect(page.getByText("Automatic, by device")).toBeVisible();

  // linked_profile is "<manufacturer>/<model>", which is exactly the profile route.
  await page.getByRole("link", { name: "ikea/LED1836G9" }).click();

  // The loader redirects a legacy-cased deep link to its slug.
  await expect(page).toHaveURL("/profiles/ikea/led1836g9");
});

test("keeps the open tab in the URL and restores it on reload", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  await page.getByRole("tab", { name: "Measurement details" }).click();
  await expect(page).toHaveURL(/\?tab=attributes/);

  await page.reload();
  await expect(page.getByRole("tab", { name: "Measurement details" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("carries the tab through the canonical redirect", async ({ page }) => {
  // A non-canonical path 301s to the slugged one; the query string has to survive that hop or
  // the link silently lands on the first tab.
  await page.goto("/profiles/signify/LCA001?tab=json");

  await expect(page.getByRole("tab", { name: "JSON" })).toHaveAttribute("aria-selected", "true");
});

test("redirects a legacy model ID to the current canonical profile URL", async ({ page }) => {
  await page.goto("/profiles/signify/hue-lca-001?tab=json");

  await expect(page).toHaveURL("/profiles/signify/lca001?tab=json");
  await expect(page.getByRole("tab", { name: "JSON" })).toHaveAttribute("aria-selected", "true");
});

test("shows a stable UTC updated timestamp", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  const updated = page.locator('time[datetime="2025-01-02T03:04:05.000Z"]');
  await expect(updated).toHaveText("Jan 2, 2025, 3:04 AM UTC");
});

test("renders an error page for an unknown profile", async ({ page }) => {
  await page.goto("/profiles/signify/does-not-exist");

  await expect(page.getByText("Page not found")).toBeVisible();
  await expect(page.getByText("404 Not Found")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await expect(page.getByRole("textbox", { name: "Search all profiles" })).toHaveValue(
    "does-not-exist",
  );
  await page.getByRole("link", { name: /Search for “does-not-exist”/ }).click();
  await expect(page).toHaveURL("/?q=does-not-exist");
});

test("shows the device metadata a contributor filled in", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  const attributes = page.getByTestId("profile-attribute");

  await expect(page.getByRole("button", { name: "Copy model ID LCA001" })).toContainText("LCA001");
  await expect(attributes.filter({ hasText: "Model ID" })).toHaveCount(0);
  await expect(attributes.filter({ hasText: "Power range" })).toContainText("0.72 – 9 W");
  const specs = page.getByRole("region", { name: "Power consumption" });
  await expect(specs).toContainText("9.5 W");
  await expect(specs).toContainText("806 lm");
  await expect(attributes.filter({ hasText: "Light efficacy" })).toContainText("90 lm/W");
  await expect(attributes.filter({ hasText: "Socket" })).toContainText("E27");
  await expect(page.getByRole("link", { name: "Zigbee", exact: true })).toHaveAttribute(
    "href",
    "/?connectivity=zigbee",
  );
  await expect(attributes.filter({ hasText: "Barcode" })).toContainText("8719514291218");
  await expect(attributes.filter({ hasText: "Mains voltage" })).toContainText("230 V");

  const resources = page.getByRole("region", { name: "External resources" });
  await expect(resources.getByRole("link", { name: /Blakadder/ })).toHaveAttribute(
    "href",
    "https://zigbee.blakadder.com/Philips_LCA001.html",
  );
  await expect(resources.getByRole("link", { name: /philips-hue.com/ })).toHaveAttribute(
    "href",
    "https://www.philips-hue.com/en-us/p/hue-white-and-color-ambiance-a60",
  );
});

test("marks a standby figure nobody could measure", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");

  // Standby power is a headline fact rather than one of the listed attributes.
  await expect(page.getByText("estimated, not measured", { exact: true })).toBeVisible();

  // The other profile measured its standby draw, so it carries no caveat.
  await page.goto("/profiles/signify/LCT010");
  await expect(
    page.getByRole("region", { name: "Energy use" }).getByText("0.3 W", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("estimated, not measured")).toBeHidden();
});

test("separates the measurement date from the profile update date", async ({ page }) => {
  await page.goto("/profiles/signify/LCA001");
  await page.getByRole("tab", { name: "Measurement details", exact: true }).click();

  await expect(
    page.getByTestId("profile-attribute").filter({ hasText: "Measurements updated" }),
  ).toContainText("May 3, 2024");
});

test("explains the power figures on hover and keyboard focus", async ({ page }) => {
  await page.goto("/profiles/signify/lca001");
  const rated = page.getByRole("button", { name: "Rated power", exact: true });
  await rated.hover();
  await expect(page.getByRole("tooltip")).toContainText("specified by the manufacturer");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await rated.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("tooltip", { name: /Highest power recorded/ })).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("tooltip", { name: /off or idle/ })).toBeVisible();
});

test.describe("touch power definitions", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 780 } });
  test("opens on a tap and dismisses outside", async ({ page }) => {
    await page.goto("/profiles/signify/lca001");
    await page.getByRole("button", { name: "Standby", exact: true }).tap();
    await expect(page.getByRole("tooltip", { name: /off or idle/ })).toBeVisible();
    await page.getByRole("heading", { name: "Power consumption" }).tap();
    await expect(page.getByRole("tooltip")).toHaveCount(0);
  });
});

test("lists profile requirements and offers a copyable YAML example without text inputs", async ({
  page,
}) => {
  await page.goto("/profiles/signify/lca001");
  await page.getByRole("button", { name: "Use in Home Assistant" }).click();
  const setup = page.getByTestId("setup-instructions");
  await expect(setup.getByRole("listitem")).toHaveText([
    "Requires Powercalc 1.16.0 or later.",
    "Compatible with Philips Hue.",
  ]);
  await expect(setup.getByRole("textbox")).toHaveCount(0);
  await setup.getByText("Device not discovered?").click();
  await expect(setup.getByText(/Settings → Devices/)).toBeVisible();
  await setup.getByText("Set up manually instead").click();
  await setup.getByText("Or configure with YAML").click();
  await expect(setup.getByRole("textbox")).toHaveCount(0);
  await expect(setup.getByRole("button", { name: /Copy/ })).toBeEnabled();
  await expect(setup.locator("pre")).toContainText("entity_id: light.my_light");
});
