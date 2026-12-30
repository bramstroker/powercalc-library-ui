import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";

import { E2E_API_BASE_URL } from "../fixtures/api";

const profile = "/profiles/yeelight/ylxd01yl";
const model = "/yeelight/YLXD01YL";
const source =
  "https://raw.githubusercontent.com/bramstroker/homeassistant-powercalc/master/profile_library" +
  model;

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
  for (const [path, initial] of [
    ["/profiles/ikea/e1746", "Continuous energy use"],
    ["/profiles/yeelight/yldd04yl", 'value="standard" selected=""'],
  ]) {
    const response = await page.goto(path);
    expect(await response!.text()).toContain(initial);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.locator(".pc-energy")).toHaveAttribute("aria-busy", "false");
    await page.waitForLoadState("networkidle");
    expect(
      await page.evaluate(
        () => (window as Window & typeof globalThis & { profileShifts: number[] }).profileShifts,
      ),
    ).toEqual([]);
  }
  const select = page.getByRole("combobox", { name: "Subprofile" });
  await expect(select).toHaveValue("standard");
  await select.selectOption("extension");
  await expect(page).toHaveURL(/variant=extension/);
  expect(requests).toEqual([]);
});
