import { gzipSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";

import { E2E_API_BASE_URL } from "../fixtures/api";

const profile = "/profiles/yeelight/ylxd01yl";
const model = "/yeelight/YLXD01YL";
const libraryUrl =
  "https://raw.githubusercontent.com/bramstroker/homeassistant-powercalc/master/profile_library";
const source = libraryUrl + model;

test("reserves the subprofile selector before options arrive", async ({ page }) => {
  const files = Promise.withResolvers<void>();
  await page.route(E2E_API_BASE_URL + "/profile" + model, (route) =>
    route.fulfill({ json: { sub_profile_select: { default: "default" } } }),
  );
  await page.route(E2E_API_BASE_URL + "/download" + model, async (route) => {
    await files.promise;
    await route.fulfill({
      json: ["nightlight", "default"].map((name) => ({
        path: name + "/model.json",
        url: source + "/" + name + "/model.json",
      })),
    });
  });
  await page.route(source + "/*/model.json", (route) => route.fulfill({ json: {} }));

  const response = await page.goto(profile);
  expect(await response!.text()).toContain('class="pc-variant"');
  const select = page.getByRole("combobox", { name: "Subprofile" });
  const panel = page.getByRole("region", { name: "Power consumption", exact: true });
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(select).toBeVisible();
  await expect(select).toBeDisabled();
  const before = await panel.boundingBox();
  const selectBefore = await select.boundingBox();
  files.resolve();
  await expect(select).toHaveValue("default");
  await expect(select).toBeEnabled();
  expect(await select.boundingBox()).toEqual(selectBefore);
  expect((await panel.boundingBox())?.y).toBe(before?.y);
  await select.selectOption("nightlight");
  await expect(page).toHaveURL(/variant=nightlight/);
  await expect(select).toHaveValue("nightlight");
});

test("keeps a stable disabled selector if the subprofile list is empty", async ({ page }) => {
  await page.goto(profile);
  const select = page.getByRole("combobox", { name: "Subprofile" });
  await expect(select).toBeDisabled();
  await expect(select.locator("option")).toHaveText("Unavailable");
  await page.goto("/profiles/signify/lca001");
  await expect(select).toHaveCount(0);
});

const observeLayout = async (page: Page) => {
  await page.addInitScript(() => {
    const shifts: number[] = [];
    Object.assign(window, { profileShifts: shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      })[]) {
        if (!entry.hadRecentInput) shifts.push(entry.value);
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
};

const expectStableLayout = async (page: Page) => {
  await page.waitForLoadState("networkidle");
  expect(
    await page.evaluate(
      () => (window as Window & typeof globalThis & { profileShifts: number[] }).profileShifts,
    ),
  ).toEqual([]);
};

test("hydrates precomputed power and the preferred variant without late requests or layout shifts", async ({
  page,
}) => {
  await page.route("**/yeelight/YLDD04YL/*/hs.csv.gz", (route) =>
    route.fulfill({ body: gzipSync("bri,hue,sat,watt\n1,0,255,1\n255,0,255,5") }),
  );
  const requests: string[] = [];
  page.on("request", (request) => {
    if (/\/(profile|download)\/|\/model\.json$/u.test(request.url())) requests.push(request.url());
  });
  await observeLayout(page);
  for (const [path, initial] of [
    ["/profiles/ikea/e1746", "Continuous energy use"],
    ["/profiles/yeelight/yldd04yl", 'value="standard" selected=""'],
  ]) {
    const response = await page.goto(path);
    expect(await response!.text()).toContain(initial);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.locator(".pc-energy")).toHaveAttribute("aria-busy", "false");
    await expectStableLayout(page);
  }
  const select = page.getByRole("combobox", { name: "Subprofile" });
  await expect(select).toHaveValue("standard");
  await select.selectOption("extension");
  await expect(page).toHaveURL(/variant=extension/);
  expect(requests).toEqual([]);
});

test("keeps the prerendered calculator and content below the graph stable", async ({
  page,
  isMobile,
}) => {
  await observeLayout(page);
  await page.addInitScript(() => {
    localStorage.setItem("powercalc.currency", "EUR");
    localStorage.setItem("powercalc.electricityPriceEurPerKwh", "0.37");
  });
  // Ensure the browser paints the static document before the scenario and local rate take effect.
  const scripts = Promise.withResolvers<void>();
  await page.route("**/*.js", async (route) => {
    await scripts.promise;
    await route.continue();
  });
  const price = page.locator(".pc-price input");
  await page.goto("/profiles/shelly/snpl-00112eu?hours=10.5", { waitUntil: "commit" });
  await expect(page.locator(".pc-slider")).toContainText("24 h");
  await page.waitForFunction(
    () => performance.getEntriesByName("first-contentful-paint").length > 0,
  );
  const priceBefore = await price.boundingBox();
  scripts.resolve();
  await expect(price).toHaveValue("0.37");
  await expect(page.locator(".pc-slider")).toContainText("10.5 h");
  expect(await price.boundingBox()).toEqual(priceBefore);
  await expectStableLayout(page);

  // A portrait tablet stacks the sidebar below the graph within the first viewport.
  if (!isMobile) await page.setViewportSize({ width: 768, height: 1160 });
  const path = "color_temp.csv.gz";
  const url = libraryUrl + "/signify/LCA001/" + path;
  const curve = Promise.withResolvers<void>();
  await page.route("**/download/signify/**", (route) => route.fulfill({ json: [{ path, url }] }));
  await page.route(url, async (route) => {
    await curve.promise;
    await route.fulfill({
      body: gzipSync("bri,mired,watt\n128,400,2\n191,400,4\n128,250,3\n191,250,5"),
    });
  });
  await page.goto("/profiles/signify/lca001");
  await expect(price).toHaveValue("0.37");
  await expect(page.locator(".pc-loading")).toBeVisible();
  curve.resolve();
  await expect(page.locator(".pc-canvas")).toBeVisible();
  await expect(page.locator(".pc-year")).toContainText("8.25 kWh");
  await expectStableLayout(page);
});

test("anchors the light count before the price field arrives", async ({ page }) => {
  // Keep the scripting layout, including the calculator, but delay hydration indefinitely.
  await page.route("**/*.js", (route) => route.abort());
  const response = await page.goto("/profiles/yeelight/yldd04yl");
  const html = await response!.text();
  const cut = html.indexOf('class="pc-price');
  expect(cut).toBeGreaterThan(0);
  const count = page.getByLabel("Number of lights");
  const complete = await count.boundingBox();
  expect(complete).not.toBeNull();
  await page.setContent(html.slice(0, cut));
  expect(await count.boundingBox()).toEqual(complete);
});

test("keeps the light count in place while hue and saturation measurements load", async ({
  page,
}) => {
  const readings = Promise.withResolvers<void>();
  const path = "/ledvance/73741";
  const url = libraryUrl + path + "/hs.csv.gz";
  await page.route(E2E_API_BASE_URL + "/download" + path + "?includePlots=1", (route) =>
    route.fulfill({ json: [{ path: "hs.csv.gz", url }] }),
  );
  await page.route(url, async (route) => {
    await readings.promise;
    await route.fulfill({
      body: gzipSync(
        "bri,hue,sat,watt\n1,0,255,1\n255,0,255,5\n1,22000,255,1\n255,22000,255,6\n1,0,100,1\n255,0,100,4",
      ),
    });
  });
  await page.goto("/profiles" + path);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const count = page.getByRole("combobox", { name: "Number of lights" });
  await expect(count).toBeVisible();
  const before = await count.boundingBox();
  readings.resolve();
  await expect(page.getByRole("slider", { name: "Light hue" })).toBeVisible();
  await expect(page.getByRole("slider", { name: "Light saturation" })).toBeVisible();
  expect(await count.boundingBox()).toEqual(before);
});
