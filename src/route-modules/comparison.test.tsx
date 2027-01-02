import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { DeviceComparison } from "../components/profile/DeviceComparison";
import { comparisons } from "../config/comparisons.mjs";
import { SITE_URL } from "../config/site";
import { CurrencyProvider } from "../context/CurrencyContext";
import { libraryQuery, type LibraryData } from "../queries/library.query";
import { queryClient } from "../queryClient";
import { CalculationStrategy } from "../types/CalculationStrategy";
import { DeviceType } from "../types/DeviceType";
import type { PowerProfile } from "../types/PowerProfile";
import { belongsToComparison, comparisonGroup, type ComparisonGroup } from "../utils/energy";

import { loader, meta } from "./comparison";
import Comparisons from "./comparisons";

const profile = (
  brand: string,
  type: DeviceType,
  formFactor: string,
  name: string,
): PowerProfile => ({
  manufacturer: { dirName: brand, fullName: brand, aliases: [] },
  modelId: name,
  name,
  deviceType: type,
  aliases: [],
  deviceSpecs: { formFactor, connectivity: ["zigbee"] },
  standbyPower: 0.3,
  mainsVoltage: 230,
  calculationStrategy: CalculationStrategy.FIXED,
  description: null,
  measureDevice: "Meter",
  measureMethod: "manual",
  measureDescription: null,
  colorModes: [],
  createdAt: new Date("2026-01-01"),
  authors: [],
  subProfileCount: 0,
  compatibleIntegrations: [],
  gtin: [],
  usageStats: { installationCount: 1, deviceCount: 1, percentage: 1 },
});

const bulb = profile("ikea", DeviceType.LIGHT, "bulb", "TRÅDFRI");
const spot = {
  ...profile("signify", DeviceType.LIGHT, "spot", "Hue White GU10"),
  deviceSpecs: { formFactor: "spot", socket: ["GU10"] },
};
const strip = profile("signify", DeviceType.LIGHT, "strip", "Hue Lightstrip");
const filament = {
  ...profile("innr", DeviceType.LIGHT, "filament", "Edison"),
  deviceSpecs: { formFactor: "filament", socket: ["E27"] },
};
const candle = { ...bulb, deviceSpecs: { formFactor: "candle", socket: ["E14"] } };
const soundbar = profile("sonos", DeviceType.SMART_SPEAKER, "soundbar", "Arc");
const sonos = profile("sonos", DeviceType.SMART_SPEAKER, "speaker", "One");
const shelly = profile("shelly", DeviceType.SMART_SWITCH, "in_wall", "1PM");
const router = {
  ...profile("avm", DeviceType.NETWORK, "router", "Router"),
  standbyPower: null,
  calculationStrategy: CalculationStrategy.FIXED,
  powerRange: { min: 8, max: 8 },
};

const load = (group: ComparisonGroup, powerProfiles: PowerProfile[]) => {
  queryClient.setQueryData(libraryQuery().queryKey, { powerProfiles } as LibraryData);
  return loader({ params: { group } } as never);
};

afterEach(() => {
  queryClient.clear();
  cleanup();
});

describe("comparison landing pages", () => {
  it.each([
    ["zigbee-bulbs", bulb, { deviceSpecs: { formFactor: "strip", connectivity: ["zigbee"] } }],
    [
      "wifi-vs-zigbee-bulbs",
      bulb,
      { deviceSpecs: { formFactor: "bulb", connectivity: ["wifi", "zigbee"] } },
    ],
    ["smart-led-strips", strip, { mainsVoltage: 120 }],
    ["e27-filament-bulbs", filament, { deviceSpecs: { formFactor: "filament", socket: ["E26"] } }],
    ["e14-candle-bulbs", candle, { deviceSpecs: { formFactor: "bulb", socket: ["E14"] } }],
    ["soundbars", soundbar, { mainsVoltage: null }],
    ["hue-gu10", spot, { name: "Hue Centris 4-spot ceiling light" }],
    ["ikea-tradfri", bulb, { name: "KAJPLATS" }],
    ["sonos-speakers", sonos, { deviceSpecs: { formFactor: "soundbar" } }],
    ["shelly", shelly, { mainsVoltage: 120 }],
    ["network-devices", router, { powerRange: { min: 8, max: 12 } }],
  ] satisfies [ComparisonGroup, PowerProfile, Partial<PowerProfile>][])(
    "restricts %s to comparable readings",
    (group, item, excluded) => {
      expect(belongsToComparison(item, group)).toBe(true);
      for (const change of [
        excluded,
        { linkedProfile: "other/id" },
        { standbyPowerEstimated: true },
        { measureDescription: "Copied from another model" },
      ]) {
        expect(belongsToComparison({ ...item, ...change }, group)).toBe(false);
      }
    },
  );

  it("only sends connected load ratings for devices that have one", async () => {
    const light = await load("ikea-vs-hue", [bulb]);
    expect(light.devices[0].deviceSpecs).not.toHaveProperty("maxLoadWatts");

    const relay = await load("shelly", [
      { ...shelly, deviceSpecs: { ...shelly.deviceSpecs, maxLoadWatts: 3500 } },
    ]);
    expect(relay.devices[0].deviceSpecs?.maxLoadWatts).toBe(3500);
  });

  it("links to a specific product family while retaining broader rankings", () => {
    expect(comparisonGroup(strip)).toBe("smart-led-strips");
    expect(belongsToComparison(strip, "philips-hue")).toBe(true);
    expect(comparisonGroup(candle)).toBe("e14-candle-bulbs");
    expect(belongsToComparison(candle, "ikea-tradfri")).toBe(true);
    expect(belongsToComparison(candle, "smart-bulbs")).toBe(false);
    expect(belongsToComparison(filament, "smart-bulbs")).toBe(false);
    expect(belongsToComparison(soundbar, "sonos-speakers")).toBe(false);
    expect(comparisonGroup(spot)).toBe("hue-gu10");
    expect(belongsToComparison(spot, "philips-hue")).toBe(true);
    expect(comparisonGroup(bulb)).toBe("ikea-tradfri");
    expect(belongsToComparison(bulb, "ikea-vs-hue")).toBe(true);
    expect(belongsToComparison(bulb, "smart-bulbs")).toBe(true);
  });

  it.each([
    ["smart-led-strips", strip, "2.19 kWh"],
    ["e27-filament-bulbs", filament, "2.63 kWh"],
    ["e14-candle-bulbs", candle, "13.14 kWh"],
    ["soundbars", soundbar, "2.19 kWh"],
  ] satisfies [ComparisonGroup, PowerProfile, string][])(
    "summarises the %s scenario from the median reading",
    async (group, item, annual) => {
      const models = [0.6, 0.1, 0.3].map((standbyPower, i) => ({
        ...item,
        modelId: "model" + i,
        standbyPower,
        maxPower: 10,
      }));
      const data = await load(group, [...models, { ...item, standbyPower: null }]);
      expect(data.devices).toHaveLength(3);
      expect(data.showPeak).toBe(group !== "soundbars");
      expect(data.summary).toContain("0.3 W");
      expect(data.summary).toContain(annual);
      expect(meta({ loaderData: data } as never)).toContainEqual({
        name: "description",
        content: data.summary,
      });
    },
  );

  it("lists the same comparison pages in the directory and its JSON-LD", () => {
    const { container } = render(
      <MemoryRouter>
        <Comparisons />
      </MemoryRouter>,
    );
    const graph = JSON.parse(
      container.querySelector('script[type="application/ld+json"]')!.textContent!,
    )["@graph"];
    const collection = graph.find(
      (item: { "@type": string }) => item["@type"] === "CollectionPage",
    );
    expect(container.querySelector('a[href^="/research"]')).toBeNull();
    for (const [group, { title }] of Object.entries(comparisons)) {
      const path = "/compare/" + group;
      expect(container.querySelector(`a[href="${path}"]`)).toHaveTextContent(title);
      expect(collection.hasPart).toContainEqual({
        "@type": "WebPage",
        name: title,
        url: SITE_URL + path,
      });
    }
  });

  it("uses the full 230 V sample in the canonical page and separates the two radio groups", async () => {
    const devices = [0.1, 0.3, 0.2].flatMap((watts, index) => [
      { ...bulb, modelId: "Z" + index, standbyPower: watts },
      {
        ...bulb,
        modelId: "W" + index,
        standbyPower: watts + 0.5,
        deviceSpecs: { formFactor: "bulb", connectivity: ["wifi" as const] },
      },
    ]);
    const data = await load("wifi-vs-zigbee-bulbs", [...devices, { ...bulb, mainsVoltage: 120 }]);
    expect(data.devices).toHaveLength(6);
    expect(data.summary).toContain("0.7 W for 3 Wi-Fi bulbs and 0.2 W for 3 Zigbee bulbs");
    const tags = meta({ loaderData: data } as never);
    expect(tags).toContainEqual({ name: "description", content: data.summary });
    expect(tags).toContainEqual(
      expect.objectContaining({
        rel: "canonical",
        href: SITE_URL + "/compare/wifi-vs-zigbee-bulbs",
      }),
    );
  });

  it("computes a router median separately and uses fixed power when filtering network equipment", async () => {
    const routers = [7, 8, 10].map((watts) => ({
      ...router,
      modelId: "R" + watts,
      powerRange: { min: watts, max: watts },
    }));
    const data = await load("network-devices", [
      ...routers,
      {
        ...router,
        modelId: "B",
        deviceSpecs: { formFactor: "bridge" },
        powerRange: { min: 2, max: 2 },
      },
    ]);
    expect(data.summary).toContain("median draw of 8 W");
    render(
      <MemoryRouter>
        <CurrencyProvider>
          <DeviceComparison {...data} />
        </CurrencyProvider>
      </MemoryRouter>,
    );
    const table = within(screen.getByRole("table"));
    expect(table.getByRole("columnheader", { name: "Fixed power" })).toBeVisible();
    expect(table.queryByText("Standby")).toBeNull();
    fireEvent.change(screen.getByRole("combobox", { name: "Device type" }), {
      target: { value: "bridge" },
    });
    expect(table.getAllByRole("row")).toHaveLength(2);
    expect(table.getByText("17.52 kWh")).toBeVisible();
  });

  it.each([
    ["smart-bulbs", bulb, "light", "light"],
    ["shelly", shelly, "smart switch", "smart-switch"],
    ["sonos-speakers", sonos, "smart speaker", "smart-speaker"],
    ["network-devices", router, "network", "network"],
  ] as const)(
    "links from %s to all profiles of the device type",
    async (group, item, label, slug) => {
      const data = await load(group, [item]);
      render(
        <MemoryRouter>
          <CurrencyProvider>
            <DeviceComparison {...data} />
          </CurrencyProvider>
        </MemoryRouter>,
      );
      expect(screen.getByRole("link", { name: `All ${label} profiles →` })).toHaveAttribute(
        "href",
        `/device-types/${slug}`,
      );
    },
  );

  it("restores both the socket and form factor from a shared Hue comparison", async () => {
    const data = await load("philips-hue", [
      spot,
      {
        ...profile("signify", DeviceType.LIGHT, "bulb", "Hue White"),
        deviceSpecs: { formFactor: "bulb", socket: ["E27"] },
      },
    ]);
    render(
      <MemoryRouter initialEntries={["/compare/philips-hue?socket=GU10&formFactor=spot"]}>
        <CurrencyProvider>
          <DeviceComparison {...data} />
        </CurrencyProvider>
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("Socket")).toHaveValue("GU10");
    expect(screen.getByLabelText("Light type")).toHaveValue("spot");
    expect(screen.getByRole("status")).toHaveTextContent("1 of 2 devices");
  });

  it("does not promote missing measurements or extrapolate from a single sample", async () => {
    expect((await load("shelly", [shelly])).summary).toBeNull();
    const data = await load("sonos-speakers", []);
    expect(meta({ loaderData: data } as never)).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
  });
});
