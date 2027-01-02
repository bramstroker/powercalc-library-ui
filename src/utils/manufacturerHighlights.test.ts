import { describe, expect, it } from "vitest";

import { studies } from "../config/research.mjs";
import { DeviceType } from "../types/DeviceType";
import type { PowerProfile } from "../types/PowerProfile";

import { manufacturerHighlights } from "./manufacturerHighlights";

const bulb = (standbyPower: number, overrides: Partial<PowerProfile> = {}) =>
  ({
    manufacturer: { fullName: "Signify", dirName: "signify", aliases: ["Philips"] },
    deviceType: DeviceType.LIGHT,
    deviceSpecs: { formFactor: "bulb" },
    name: "Hue White",
    mainsVoltage: 230,
    standbyPower,
    ...overrides,
  }) as PowerProfile;

describe("manufacturer highlights", () => {
  it("summarises only the largest group of comparable, independently measured devices", () => {
    const { standby, links } = manufacturerHighlights([
      bulb(0.1),
      bulb(0.3),
      bulb(0.7),
      bulb(1, { mainsVoltage: 120 }),
      bulb(1, { deviceSpecs: { formFactor: "strip" } }),
      bulb(1, { standbyPowerEstimated: true }),
      bulb(1, { linkedProfile: "signify/abc" }),
      bulb(1, { measureDescription: "Copied from another profile" }),
      bulb(1, { deviceType: DeviceType.SMART_SPEAKER, deviceSpecs: { formFactor: "speaker" } }),
    ]);
    expect(standby).toBe("Median standby power was 0.3 W across 3 bulbs measured at 230 V.");
    expect(links.map((link) => link.to)).toEqual([
      "/compare/philips-hue",
      "/compare/ikea-vs-hue",
      "/compare/smart-led-strips",
    ]);
  });

  it("omits a median for tiny samples and links to the study for eligible plugs", () => {
    const { standby, links } = manufacturerHighlights([
      bulb(0.3, {
        manufacturer: { fullName: "Shelly", dirName: "shelly", aliases: [] },
        deviceType: DeviceType.SMART_SWITCH,
        deviceSpecs: { formFactor: "plug" },
        standbyPowerOn: 0.7,
      }),
    ]);
    expect(standby).toBeNull();
    expect(links.map((link) => link.to)).toEqual(["/compare/smart-plugs", studies.plugs.path]);
  });

  it("prioritises brand comparisons and limits the number of links", () => {
    const { links } = manufacturerHighlights([
      bulb(0.1, { name: "Hue White GU10", deviceSpecs: { formFactor: "spot", socket: ["GU10"] } }),
      bulb(0.3, { deviceSpecs: { formFactor: "bulb", connectivity: ["zigbee"] } }),
      bulb(0.6, {
        deviceType: DeviceType.SMART_SWITCH,
        deviceSpecs: { formFactor: "plug" },
        standbyPowerOn: 0.9,
      }),
    ]);
    expect(links.map((link) => link.to)).toEqual([
      "/compare/philips-hue",
      "/compare/hue-gu10",
      "/compare/ikea-vs-hue",
    ]);
  });

  it("omits unrelated links and unverified readings", () => {
    expect(manufacturerHighlights([bulb(0.3, { standbyPowerEstimated: true })])).toEqual({
      labProfiles: 0,
      standby: null,
      links: [],
    });
  });
});
