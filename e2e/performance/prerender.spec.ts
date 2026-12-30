import { expect, test } from "@playwright/test";

import { E2E_API_BASE_URL } from "../fixtures/api";

test.use({ javaScriptEnabled: false });

test("shows the first page of profiles and their links before hydration", async ({ page }) => {
  await page.goto("/");
  const results = page.locator("main");
  await expect(results.getByRole("link")).toHaveCount(25);
  const model = results.getByRole("link", { name: /ZW117/ });
  await expect(model).toBeVisible();
  await expect(model).toHaveAttribute("href", "/profiles/aeotec/zw117");
  await expect(
    results.getByText("Range Extender 6", { exact: true }).filter({ visible: true }),
  ).toHaveCount(1);
});

test("reserves space for the local tariff without showing a default cost", async ({ page }) => {
  await page.goto("/profiles/signify/lca001");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar.locator(".pc-static")).toContainText("kWh/year in standby");
  await expect(bar.locator(".pc-year span")).toHaveCSS("visibility", "hidden");
  await expect(bar.locator(".pc-price input")).toHaveCSS("visibility", "hidden");
});

test("shows the initial profile attributes without JavaScript", async ({ page }) => {
  await page.goto("/profiles/aeotec/zw117");

  await expect(
    page.getByRole("heading", { name: "Aeotec Range Extender 6", level: 1 }),
  ).toBeVisible();
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveCount(1);
  await expect(heading).toContainText("ZW117");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://library.powercalc.nl/profiles/aeotec/zw117",
  );
  for (const href of [
    "/",
    "/manufacturers/aeotec",
    "/contributors/bramstroker",
    "/device-types/network",
    "/analytics/profiles",
  ]) {
    await expect(page.locator('main a[href="' + href + '"]').first()).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Z-Wave", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Measurement", exact: true })).toBeVisible();
  await expect(page.getByText("Zhurui PR10", { exact: true })).toBeVisible();
  await expect(page.getByText("Loading profile details…", { exact: true })).toHaveCount(0);
});

test("publishes the canonical Device API URL before hydration", async ({ page }) => {
  await page.goto("/profiles/antela/antela-9w-rgb-cct");
  const deviceUrl = E2E_API_BASE_URL + "/devices/antela/ANTELA-9W-RGB%2BCCT";
  await expect(page.locator('head link[rel="alternate"][type="application/json"]')).toHaveAttribute(
    "href",
    deviceUrl,
  );
  await expect(page.getByRole("link", { name: /Device API .*JSON/ })).toHaveAttribute(
    "href",
    deviceUrl,
  );
});

test("keeps the first columns in place when the HTML arrives in chunks", async ({ page }) => {
  // Use the route origin so setContent also loads the profile stylesheet.
  const response = await page.goto("/profiles/yeelight/yldd04yl");
  const html = await response!.text();
  // Pause inside the search field, after Explore and before the setup and price controls.
  // Paint each prefix independently so the test doesn't depend on TCP timing.
  const explore = html.indexOf('id="explore-button"');
  const cuts: [string, number][] = [
    ['form[role="search"]', html.indexOf("<input", html.indexOf('role="search"'))],
    ["#explore-button .MuiButton-startIcon", html.indexOf("</svg>", explore) + "</svg>".length],
    ["#explore-button", html.indexOf("</button>", explore) + "</button>".length],
    [".pc-brand", html.indexOf('class="pc-meta"')],
    [".pc-title h1", html.indexOf('data-testid="profile-setup"')],
    [".pc-specs", html.indexOf('id="pc-calculator"')],
  ];
  await page.setContent(html);
  for (const [selector, cut] of cuts) {
    expect(cut).toBeGreaterThan(0);
    const element = page.locator(selector);
    const complete = await element.boundingBox();
    expect(complete).not.toBeNull();
    await page.setContent(html.slice(0, cut));
    const partial = await element.boundingBox();
    expect(partial?.x, selector).toBe(complete?.x);
    expect(partial?.y, selector).toBe(complete?.y);
    await page.setContent(html);
  }
});

test("reserves each power column before all readings arrive", async ({ page }) => {
  const response = await page.goto("/profiles/signify/lca001");
  const html = await response!.text();
  const cut = html.indexOf("</div>", html.indexOf("Rated power", html.indexOf('id="pc-power"')));
  expect(cut).toBeGreaterThan(0);
  const reading = page.locator(".pc-specs dl > div").nth(2);
  const complete = await reading.boundingBox();
  expect(complete).not.toBeNull();
  await page.setContent(html.slice(0, cut));
  await expect(page.locator(".pc-specs dl > div")).toHaveCount(3);
  expect(await reading.boundingBox()).toEqual(complete);
});
