import { gzipSync } from "node:zlib";

import { expect, test } from "@playwright/test";

import { library, mockApi } from "./fixtures/api";

const files =
  "https://raw.githubusercontent.com/bramstroker/homeassistant-powercalc/master/profile_library/";
const model = {
  created_at: "2026-01-01",
  updated_at: "2026-12-01",
  calculation_strategy: "fixed",
  mains_voltage: 230,
};
const light = {
  ...library.manufacturers[0].models[0],
  linked_profile: null,
  standby_power_estimated: false,
  standby_power: 0.33,
  max_power: 8.5,
};

test.use({ locale: "en-IE" });
test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "signify",
            full_name: "Signify",
            models: [light, { ...light, id: "strip", name: "Hue strip", sub_profile_count: 2 }],
          },
          {
            dir_name: "amazon",
            full_name: "Amazon",
            models: [
              {
                ...model,
                id: "B7W64E",
                name: "Echo Dot",
                device_type: "smart_speaker",
                calculation_strategy: "linear",
                standby_power: 0.9,
              },
            ],
          },
          {
            dir_name: "dreo",
            full_name: "Dreo",
            models: [
              {
                ...model,
                id: "DR-HAF001S",
                name: "Fan",
                device_type: "fan",
                calculation_strategy: "linear",
                standby_power: 0.87,
              },
            ],
          },
          {
            dir_name: "canon",
            full_name: "Canon",
            models: [{ ...model, id: "TS5050", name: "PIXMA", device_type: "printer" }],
          },
          {
            dir_name: "shelly",
            full_name: "Shelly",
            models: [
              {
                ...model,
                id: "SNPL-00112EU",
                name: "Plus Plug S",
                device_type: "smart_switch",
                device_specs: { form_factor: "plug" },
                standby_power: 0.74,
                standby_power_on: 1.01,
                sub_profile_count: 2,
              },
              {
                ...model,
                id: "relay",
                name: "In-wall relay",
                device_type: "smart_switch",
                device_specs: { form_factor: "in_wall" },
                standby_power: 0.5,
                standby_power_on: 1,
              },
            ],
          },
          {
            dir_name: "reolink",
            full_name: "Reolink",
            models: [
              {
                ...model,
                id: "E340",
                name: "E1 Zoom",
                device_type: "camera",
                calculation_strategy: "composite",
              },
            ],
          },
          {
            dir_name: "roborock",
            full_name: "Roborock",
            models: [
              {
                ...model,
                id: "dock",
                name: "Dock",
                device_type: "vacuum_robot",
                calculation_strategy: "composite",
                standby_power: 2,
              },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/profile/amazon/*", (route) =>
    route.fulfill({
      json: {
        linear_config: {
          calibrate: ["0 -> 1.63", "30 -> 1.86", "70 -> 2.34", "80 -> 2.3", "100 -> 2.51"],
        },
      },
    }),
  );
  await page.route("**/profile/dreo/*", (route) =>
    route.fulfill({
      json: {
        linear_config: {
          attribute: "percentage",
          calibrate: ["25 -> 24.52", "50 -> 30.29", "75 -> 34.33", "100 -> 39.62"],
        },
      },
    }),
  );
  await page.route("**/profile/canon/*", (route) =>
    route.fulfill({ json: { fixed_config: { states_power: { idle: 2.15, printing: 10.8 } } } }),
  );
  await page.route("**/profile/roborock/*", (route) =>
    route.fulfill({
      json: { composite_config: { mode: "sum_all", strategies: [{ fixed: { power: 510 } }] } },
    }),
  );
});

test("splits a camera's daily use between night and day modes", async ({ page }) => {
  const branch = (state: string, power: number) => ({
    condition: {
      condition: "state",
      entity_id: "[[entity_by_translation_key:day_night_state]]",
      state,
    },
    fixed: { power, states_power: { off: power } },
  });
  await page.route("**/profile/reolink/E340", (route) =>
    route.fulfill({
      json: {
        composite_config: {
          mode: "stop_at_first",
          strategies: [branch("day", 1.9), branch("night", 4.5)],
        },
      },
    }),
  );
  await page.goto("/profiles/reolink/e340");
  const facts = page.getByRole("region", { name: "Power consumption" });
  await expect(facts.locator("dl > div").filter({ hasText: "Day mode" })).toContainText("1.9 W");
  await expect(facts.locator("dl > div").filter({ hasText: "Night mode" })).toContainText("4.5 W");
  const calculator = page.getByRole("region", { name: "Energy & costs" });
  const night = calculator.getByRole("slider", { name: "Night mode per day" });
  const total = calculator.locator(".pc-year");
  await expect(night).toHaveValue("12");
  await expect(total).toContainText("28.03 kWh");
  await calculator.getByLabel(/Electricity price/).fill("0.30");
  await expect(total).toContainText("€8.41");
  await night.press("ArrowRight");
  await expect(page).toHaveURL("/profiles/reolink/e340?hours=12.5");
  await page.reload();
  await expect(calculator).toContainText("12.5 h/day at 4.5 W");
  await expect(calculator).toContainText("11.5 h/day at 1.9 W");
  await expect(total).toContainText("28.51 kWh");
  await expect(total).toContainText("€8.55");
  await page.setViewportSize({ width: 320, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await night.press("Home");
  await expect(total).toContainText("16.64 kWh");
  await night.press("End");
  await expect(total).toContainText("39.42 kWh");
  await calculator.getByRole("button", { name: "Reset scenario" }).click();
  await expect(night).toHaveValue("12");
  await expect(total).toContainText("€8.41");
});

test("estimates white light from the selected sample, shares count and reuses the curve", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  const path = "color_temp.csv.gz";
  const url = files + "signify/LCA001/" + path;
  const requests: string[] = [];
  await page.route("**/download/signify/**", (route) => {
    requests.push("list");
    return route.fulfill({ json: [{ path, url }] });
  });
  await page.route(url, (route) => {
    requests.push("measurements");
    return route.fulfill({
      body: gzipSync("bri,mired,watt\n128,400,2\n255,400,8\n128,250,3\n255,250,8.5"),
    });
  });
  await page.goto("/profiles/signify/lca001?hours=0");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar).toContainText("2.89 kWh");
  await expect(bar.getByRole("slider", { name: "Brightness" })).toBeVisible();
  expect(requests).toEqual(["list", "measurements"]);
  await bar.getByLabel("Number of lights").selectOption("3");
  await bar.getByRole("slider", { name: /Light on/ }).press("ArrowRight");
  await expect(bar).toContainText("at 2 W each");
  await bar.getByRole("slider", { name: "Brightness" }).press("End");
  await expect(bar).toContainText("at 8 W each");
  await bar.getByRole("slider", { name: "Brightness" }).press("Home");
  await expect(bar).toContainText("at 2 W each");
  await bar.getByRole("slider", { name: "Color temperature" }).press("End");
  await expect(bar).toContainText("at 3 W each");
  await expect(bar).toContainText("4000 K");
  await expect(bar).toContainText(((0.5 * 3 + 23.5 * 0.33) * 0.365 * 3).toFixed(2) + " kWh");
  await page.getByRole("tab", { name: "Graphs" }).click();
  await expect(page.getByRole("img", { name: /Brightness/ })).toBeVisible();
  expect(requests).toEqual(["list", "measurements"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.reload();
  await expect(bar).toContainText("at 3 W each");
  await expect(page.locator(".pc-compare")).toHaveAttribute("href", "/compare/philips-hue");
  await page.locator(".pc-compare").click();
  await expect(page.getByRole("table")).toContainText("2.89 kWh");
  await expect(page.getByRole("slider")).toHaveCount(0);
});

test("uses a labelled peak on a missing curve and no borrowed peak for a strip variant", async ({
  page,
}) => {
  await page.goto("/profiles/signify/lca001?hours=4");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar).toContainText("Assumes the measured maximum");
  await expect(bar).toContainText("14.82 kWh");
  await expect(bar.getByRole("slider", { name: "Brightness" })).toHaveCount(0);
  const links = ["standard_length", "extension"].map((v) => ({
    path: v + "/brightness.csv",
    url: files + "signify/strip/" + v + "/brightness.csv",
  }));
  await page.route("**/download/signify/strip*", (route) => route.fulfill({ json: links }));
  await page.route(links[0].url, (route) => route.fulfill({ body: "bri,watt\n1,0.5\n255,7" }));
  await page.route(links[1].url, (route) => route.fulfill({ body: "bri,watt\n255,invalid" }));
  await page.goto("/profiles/signify/strip?hours=4");
  await expect(bar).toContainText("at 7 W");
  await page.getByLabel("Subprofile").selectOption("extension");
  await expect(bar).toContainText("Active power unavailable");
  await expect(bar.locator(".pc-result")).not.toContainText("kWh");
});

test("keeps the comparison basis separate from the selected Home Assistant variant", async ({
  page,
}) => {
  const links = ["a", "b"].map((v) => ({
    path: v + "/model.json",
    url: files + "shelly/SNPL-00112EU/" + v + "/model.json",
  }));
  await page.route("**/download/shelly/**", (route) => route.fulfill({ json: links }));
  await page.route("**/profile/shelly/**", (route) =>
    route.fulfill({ json: { sub_profile_select: { default: "b" } } }),
  );
  await page.route(links[0].url, (route) =>
    route.fulfill({ json: { standby_power: 0.5, standby_power_on: 1 } }),
  );
  await page.route(links[1].url, (route) =>
    route.fulfill({ json: { standby_power: 0.6, standby_power_on: 1.1 } }),
  );
  await page.goto("/compare/smart-plugs?hours=8");
  await expect(page.getByRole("table")).toContainText("7.27 kWh");
  await page.getByRole("link", { name: /Plus Plug/ }).click();
  await expect(page.locator(".pc-year")).toContainText("7.27 kWh");
  await expect(page.getByLabel("Subprofile")).toHaveValue("b");
  await page.getByRole("button", { name: "Use selected subprofile" }).click();
  await expect(page.locator(".pc-year")).toContainText("6.72 kWh");
  await page.getByLabel("Subprofile").selectOption("a");
  await expect(page.locator(".pc-year")).toContainText("5.84 kWh");
  await expect(page.locator(".pc-compare")).toHaveAttribute("href", "/compare/smart-plugs?hours=8");
});

test("uses calibrated speaker volume and fan speed, keeps speaker comparisons in standby", async ({
  page,
}) => {
  await page.goto("/profiles/amazon/b7w64e?hours=8");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar).toContainText("at 1.86 W");
  const volume = bar.getByRole("slider", { name: "Volume" });
  await volume.press("ArrowRight");
  await expect(bar).toContainText("at 2.34 W");
  await volume.press("ArrowRight");
  await expect(bar).toContainText("at 2.3 W");
  await page.locator(".pc-compare").click();
  await expect(page).toHaveURL("/compare/echo-vs-nest");
  await expect(page.getByRole("table")).toContainText("7.88 kWh");
  await page.goto("/profiles/dreo/dr-haf001s?hours=8");
  await expect(bar).toContainText("at 30.29 W");
  await expect(page.getByRole("img", { name: /Fan speed 50%, 30.29 W/ })).toBeVisible();
  await bar.getByRole("slider", { name: "Fan speed" }).press("End");
  await expect(bar).toContainText("at 39.62 W");
  await expect(page.getByRole("img", { name: /Fan speed 100%, 39.62 W/ })).toBeVisible();
  await page.locator(".pc-canvas").click({ position: { x: 1, y: 40 } });
  await expect(bar).toContainText("at 24.52 W");
});

test("uses minutes against measured printer idle, never adds partial dock loads", async ({
  page,
}) => {
  await page.goto("/profiles/canon/ts5050?minutes=0");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar).toContainText("18.83 kWh");
  await expect(bar).toContainText("24 h/day");
  await bar.getByRole("slider", { name: /Printing/ }).press("End");
  await expect(bar).toContainText("21.99 kWh");
  await expect(page.getByRole("table")).toContainText("Cost / min");
  await page.goto("/profiles/roborock/dock?minutes=60");
  await expect(bar).toContainText("Docked standby only");
  await expect(bar).toContainText("17.52 kWh");
  await expect(bar.getByRole("slider")).toHaveCount(0);
  await expect(bar).not.toContainText("510");
});

test("uses a measured brightness for color-only lamps and identifies the color", async ({
  page,
}) => {
  const url = files + "signify/LCA001/hs.csv";
  await page.route("**/download/signify/**", (route) =>
    route.fulfill({ json: [{ path: "hs.csv", url }] }),
  );
  await page.route(url, (route) =>
    route.fulfill({
      body: "bri,hue,sat,watt\n128,0,255,1.3\n255,0,255,4.7\n128,32768,255,1.7\n255,32768,255,5.5",
    }),
  );
  await page.goto("/profiles/signify/lca001?hours=1&brightness=50");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar).toContainText("at 1.3 W");
  await bar.getByRole("slider", { name: "Light hue" }).press("End");
  await expect(bar).toContainText("at 1.7 W");
  await expect(bar).toContainText("180° hue and 100% saturation");
});

test("changes a measured fixed mode and preserves it when sharing", async ({ page }) => {
  await page.route("**/profile/canon/*", (route) =>
    route.fulfill({
      json: { fixed_config: { states_power: { idle: 2.15, printing: 10.8, scanning: 6 } } },
    }),
  );
  await page.goto("/profiles/canon/ts5050?minutes=10");
  const bar = page.getByRole("region", { name: "Energy use" });
  await expect(bar).toContainText("at 10.8 W");
  await bar.getByLabel("Operating mode").selectOption("Scanning");
  await expect(page).toHaveURL("/profiles/canon/ts5050?minutes=10&mode=Scanning");
  await page.reload();
  await expect(bar).toContainText("at 6 W");
  await expect(bar).toContainText("19.07 kWh");
});

test("uses a plain curve when a compressed file is unreadable", async ({ page }) => {
  const base = files + "signify/LCA001/";
  const paths = ["brightness.csv", "brightness.csv.gz"];
  await page.route("**/download/signify/**", (route) =>
    route.fulfill({ json: paths.map((path) => ({ path, url: base + path })) }),
  );
  await page.route(base + "brightness.csv.gz", (route) => route.fulfill({ body: "bad gzip" }));
  await page.route(base + "brightness.csv", (route) =>
    route.fulfill({ body: "bri,watt\n128,2\n255,7.5" }),
  );
  await page.goto("/profiles/signify/lca001?hours=1&brightness=100");
  await expect(page.getByRole("region", { name: "Energy use" })).toContainText("at 7.5 W");
});

test("opens an in-wall comparison in its off state and never transfers active hours back", async ({
  page,
}) => {
  await page.goto("/compare/shelly");
  await expect(page.getByRole("table")).toContainText("4.38 kWh");
  await page.getByRole("link", { name: /In-wall relay/ }).click();
  await expect(page.getByRole("slider")).toHaveValue("0");
  await expect(page.locator(".pc-year")).toContainText("4.38 kWh");
  await page.getByRole("slider").press("End");
  await expect(page.locator(".pc-year")).toContainText("8.76 kWh");
  await expect(page.locator(".pc-compare")).toHaveAttribute("href", "/compare/shelly");
  await page.getByRole("link", { name: /Back to results/ }).click();
  await expect(page).toHaveURL("/compare/shelly");
  await expect(page.getByRole("table")).toContainText("4.38 kWh");
});

test("the light profile connects the white graph and estimate and preserves the rate on reset", async ({
  page,
}) => {
  const path = "color_temp.csv.gz";
  const url = files + "signify/LCA001/" + path;
  await page.route("**/download/signify/**", (route) => route.fulfill({ json: [{ path, url }] }));
  await page.route(url, (route) =>
    route.fulfill({
      body: gzipSync(
        "bri,mired,watt\n128,400,2\n191,400,4\n255,400,8\n128,250,3\n191,250,5\n255,250,8.5",
      ),
    }),
  );
  await page.goto("/profiles/signify/lca001");
  await expect(page.getByRole("button", { name: "Copy model ID LCA001" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Power" })).toHaveCount(0);
  const energy = page.getByRole("region", { name: "Energy & costs" });
  const total = energy.locator(".pc-year");
  await expect(total).toContainText("8.25 kWh");
  const price = energy.getByLabel(/Electricity price/);
  await price.fill("0.50");
  await energy.getByLabel("Number of lights").selectOption("2");
  await energy.getByLabel("Color temperature").press("End");
  await expect(page.getByRole("img", { name: /Brightness 75%, 5 W, 4000 K/ })).toBeVisible();
  await expect(total).toContainText("19.42 kWh");
  await expect(total).toContainText("9.71");
  const chart = page.locator(".pc-canvas");
  const bounds = await chart.boundingBox();
  await chart.click({ position: { x: bounds!.width / 2, y: 50 } });
  await expect(energy.getByLabel("Brightness")).toHaveValue("50");
  await expect(energy).toContainText("3 W each");
  await energy.getByLabel("Light on per day").press("Home");
  await expect(total).toContainText("5.78 kWh");
  await page.reload();
  await expect(total).toContainText("5.78 kWh");
  await energy.getByRole("button", { name: "Reset scenario" }).click();
  await expect(total).toContainText("8.25 kWh");
  await expect(price).toHaveValue("0.50");
  await expect(page).toHaveURL(/lca001$/);
  await page.setViewportSize({ width: 320, height: 780 });
  await expect(page.getByRole("tab", { name: "Graphs" })).toHaveAttribute("aria-selected", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("uses a separate calibration for each fan mode and resets to the base mode", async ({
  page,
}) => {
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "dyson",
            full_name: "Dyson",
            models: [
              {
                ...model,
                id: "TP07",
                name: "Fan",
                device_type: "fan",
                calculation_strategy: "composite",
                standby_power: 1,
              },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/profile/dyson/*", (route) =>
    route.fulfill({
      json: {
        composite_config: [
          {
            condition: { attribute: "oscillating", state: true },
            linear: { calibrate: ["50 -> 8", "100 -> 30"] },
          },
          {
            condition: { attribute: "oscillating", state: false },
            linear: { calibrate: ["50 -> 6", "100 -> 28"] },
          },
        ],
      },
    }),
  );
  await page.goto("/profiles/dyson/tp07");
  const mode = page.getByLabel("Fan mode");
  await expect(mode).toHaveValue("Stationary");
  await expect(page.locator(".pc-year")).toContainText("16.06 kWh");
  await mode.selectOption("Oscillating");
  await expect(page.locator(".pc-year")).toContainText("18.98 kWh");
  await expect(page.getByRole("img", { name: /Fan speed 50%, 8 W/ })).toBeVisible();
  await page.reload();
  await expect(mode).toHaveValue("Oscillating");
  await page.getByRole("button", { name: "Reset scenario" }).click();
  await expect(mode).toHaveValue("Stationary");
});

test("shows only the measured idle draw for a mower with identical non-charging states", async ({
  page,
}) => {
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "mammotion",
            full_name: "Mammotion",
            models: [
              {
                ...model,
                id: "sample",
                name: "Mower",
                device_type: "lawn_mower_robot",
                calculation_strategy: "composite",
                standby_power: 2,
              },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/profile/mammotion/*", (route) =>
    route.fulfill({
      json: {
        composite_config: [{ fixed: { states_power: { error: 2, mowing: 2, returning: 2 } } }],
      },
    }),
  );
  await page.goto("/profiles/mammotion/sample");
  const calculator = page.getByRole("region", { name: "Energy & costs" });
  await expect(calculator).toContainText("Docked standby only");
  await expect(calculator).toContainText("17.52 kWh");
  await expect(calculator.getByRole("slider")).toHaveCount(0);
  await expect(calculator.getByRole("table")).toHaveCount(0);
});

test("uses the selected relay increment, shares the schedule and resets it", async ({ page }) => {
  const paths = ["eco/model.json", "normal/model.json"];
  const links = paths.map((path) => ({ path, url: files + "relay/dual/" + path }));
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "relay",
            full_name: "Relay",
            models: [
              {
                ...model,
                id: "dual",
                name: "Dual",
                device_type: "smart_switch",
                calculation_strategy: "multi_switch",
                standby_power: 0.6,
                sub_profile_count: 2,
                only_self_usage: true,
              },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/download/relay/**", (route) => route.fulfill({ json: links }));
  await page.route("**/profile/relay/**", (route) =>
    route.fulfill({ json: { multi_switch_config: { power: 0.4 } } }),
  );
  await page.route(links[0].url, (route) =>
    route.fulfill({ json: { multi_switch_config: { power: 0.3 } } }),
  );
  await page.route(links[1].url, (route) => route.fulfill({ json: {} }));
  await page.goto("/profiles/relay/dual?hours=8");
  const count = page.getByRole("spinbutton", { name: /Relays switched on together/ });
  await count.fill("2");
  await expect(page.locator(".pc-year")).toContainText("7.01 kWh");
  await expect(page).toHaveURL(/relays=2/);
  await page.reload();
  await expect(count).toHaveValue("2");
  await expect(page.locator(".pc-year")).toContainText("7.01 kWh");
  await page.getByLabel("Subprofile").selectOption("normal");
  await expect(count).toHaveValue("1");
  await expect(page.locator(".pc-result")).toContainText("8 h/day at 1 W");
  await page.getByRole("button", { name: "Reset scenario" }).click();
  await expect(page.locator(".pc-year")).toContainText("8.76 kWh");
});

test("combines measured camera subprofiles and preserves explicit single-mode links", async ({
  page,
}) => {
  const links = ["default", "infrared"].map((name) => ({
    path: name + "/model.json",
    url: files + "camera/indoor/" + name + "/model.json",
  }));
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "camera",
            full_name: "Camera",
            models: [
              {
                ...model,
                id: "indoor",
                name: "Indoor",
                device_type: "camera",
                sub_profile_count: 2,
              },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/download/camera/**", (route) => route.fulfill({ json: links }));
  await page.route("**/profile/camera/**", (route) => route.fulfill({ json: {} }));
  await page.route(links[0].url, (route) =>
    route.fulfill({ json: { fixed_config: { power: 2 } } }),
  );
  await page.route(links[1].url, (route) =>
    route.fulfill({ json: { fixed_config: { power: 4 } } }),
  );
  await page.goto("/profiles/camera/indoor");
  const sub = page.getByLabel("Subprofile");
  await expect(page.locator(".pc-year")).toContainText("26.28 kWh");
  await sub.selectOption("infrared");
  await expect(page.locator(".pc-year")).toContainText("35.04 kWh");
  await page.reload();
  await expect(page.locator(".pc-year")).toContainText("35.04 kWh");
  await sub.selectOption({ label: "Day and night" });
  await page.getByLabel("Night mode per day").press("Home");
  await expect(page.locator(".pc-year")).toContainText("17.52 kWh");
});

test("uses color measurements when the white table has no curves", async ({ page }) => {
  const links = ["color_temp.csv", "hs.csv"].map((path) => ({
    path,
    url: files + "signify/LCA001/" + path,
  }));
  await page.route("**/download/signify/**", (route) => route.fulfill({ json: links }));
  await page.route(links[0].url, (route) =>
    route.fulfill({ body: "bri,mired,watt\n1,1,1\n100,2,2\n255,3,3" }),
  );
  await page.route(links[1].url, (route) =>
    route.fulfill({ body: "bri,hue,sat,watt\n1,0,0,1\n255,0,0,6" }),
  );
  await page.goto("/profiles/signify/lca001");
  await expect(page.locator(".pc-result")).toContainText("at 6 W");
  await expect(page.getByRole("img", { name: /Brightness 100%, 6 W/ })).toBeVisible();
});

test("keeps optional fan loads in the active hours and resets them", async ({ page }) => {
  await page.route("**/library/full", (route) =>
    route.fulfill({
      json: {
        manufacturers: [
          {
            dir_name: "dreo",
            full_name: "Dreo",
            models: [
              {
                ...model,
                id: "fan",
                name: "Fan",
                device_type: "fan",
                calculation_strategy: "composite",
                standby_power: 1,
              },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/profile/dreo/fan", (route) =>
    route.fulfill({
      json: {
        composite_config: {
          mode: "sum_all",
          strategies: [
            { linear: { calibrate: ["50 -> 5", "100 -> 10"] } },
            {
              condition: { condition: "state", attribute: "oscillating", state: true },
              fixed: { power: 2 },
            },
          ],
        },
      },
    }),
  );
  await page.goto("/profiles/dreo/fan");
  const extra = page.getByRole("checkbox", { name: /Oscillation/ });
  await expect(page.locator(".pc-year")).toContainText("14.60 kWh");
  await extra.check();
  await expect(page.locator(".pc-year")).toContainText("17.52 kWh");
  await page.reload();
  await expect(extra).toBeChecked();
  await page.getByRole("button", { name: "Reset scenario" }).click();
  await expect(extra).not.toBeChecked();
  await expect(page.locator(".pc-year")).toContainText("14.60 kWh");
});
