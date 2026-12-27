import { describe, expect, it } from "vitest";

import csv from "../data/smart-plugs-2026-12.csv?raw";
import { DeviceType } from "../types/DeviceType";
import type { PowerProfile } from "../types/PowerProfile";

import { belongsToComparison, median, annualKwh } from "./energy";
import { sample, medianOff, medianOn, networkSample, scheduledUse } from "./plugStudy";

describe("December 2026 plug study", () => {
  it("keeps all source links and excludes duplicate and copied measurements", () => {
    const rows = csv
      .trim()
      .split("\n")
      .slice(1)
      .map((row) => row.split(","));
    expect(rows).toHaveLength(63);
    expect(new Set(rows.map((r) => r[8])).size).toBe(63);
    expect(
      rows.every(
        (r) => r.length === 9 && r[8].startsWith("https://library.powercalc.nl/profiles/"),
      ),
    ).toBe(true);
    for (const flag of ["duplicate", "copied"])
      expect(rows.filter((r) => r[7] === flag)).toHaveLength(3);
    expect(sample).toHaveLength(57);
    expect(medianOff).toBe(0.378);
    expect(medianOn).toBe(0.91);
    expect(networkSample("zigbee")).toEqual({ count: 17, off: 0.23, on: 0.8 });
    expect(networkSample("wifi")).toEqual({ count: 15, off: 0.6, on: 1.03 });
  });
  it("takes the median after calculating each schedule", () => {
    expect(median([])).toBeNull();
    expect(median([3, 5, 0, 1])).toBe(2);
    expect(scheduledUse(0)).toBeCloseTo(3.31128);
    expect(scheduledUse(8)).toBeCloseTo(5.0224);
    expect(scheduledUse(24)).toBeCloseTo(7.9716);
    const energy = (id: string) => {
      const p = sample.find((p) => p.brand === "ikea" && p.model === id)!;
      return annualKwh(p.off, 16) + annualKwh(p.on, 8);
    };
    expect(energy("E2491")).toBeCloseTo(2.66);
    expect(energy("E2206")).toBeCloseTo(3.68);
    expect(annualKwh(0.5, 16) - energy("E2206")).toBeCloseTo(-0.76);
    expect(annualKwh(3, 16) - energy("E2206")).toBeCloseTo(13.84);
  });
});

describe("comparison membership", () => {
  const light = {
    manufacturer: { dirName: "signify", fullName: "Signify", aliases: ["Philips"] },
    name: "Hue White",
    deviceType: DeviceType.LIGHT,
    deviceSpecs: { formFactor: "bulb" },
    standbyPower: 0.21,
  } as PowerProfile;
  it("includes Hue bulbs across relevant comparisons and excludes other light types from bulb rankings", () => {
    for (const group of ["philips-hue", "smart-bulbs", "ikea-vs-hue"] as const) {
      expect(belongsToComparison(light, group)).toBe(true);
      expect(belongsToComparison({ ...light, standbyPowerEstimated: true }, group)).toBe(false);
      expect(belongsToComparison({ ...light, linkedProfile: "other/model" }, group)).toBe(false);
    }
    const strip = { ...light, deviceSpecs: { formFactor: "strip" } };
    expect(belongsToComparison(strip, "philips-hue")).toBe(true);
    expect(belongsToComparison(strip, "smart-bulbs")).toBe(false);
    expect(belongsToComparison({ ...light, name: "WiZ" }, "ikea-vs-hue")).toBe(false);
  });
  it("uses only documented docked idle readings, including profiles with no empty dock value", () => {
    const robot = {
      ...light,
      deviceType: DeviceType.VACUUM_ROBOT,
      modelId: "NewRobot",
      standbyPower: 0.3,
      dockedIdlePower: 2,
    };
    expect(belongsToComparison(robot, "robot-vacuums")).toBe(true);
    expect(belongsToComparison({ ...robot, standbyPower: null }, "robot-vacuums")).toBe(true);
    expect(belongsToComparison({ ...robot, standbyPowerEstimated: true }, "robot-vacuums")).toBe(
      true,
    );
    expect(belongsToComparison({ ...robot, linkedProfile: "other/robot" }, "robot-vacuums")).toBe(
      false,
    );
    for (const watts of [undefined, 0, -1, NaN, Infinity]) {
      expect(belongsToComparison({ ...robot, dockedIdlePower: watts }, "robot-vacuums")).toBe(
        false,
      );
    }
  });
  it("limits the radio comparison to distinct 230 V models and a single target radio", () => {
    const plug: PowerProfile = {
      ...light,
      deviceType: DeviceType.SMART_SWITCH,
      deviceSpecs: { formFactor: "plug", connectivity: ["wifi", "matter"] },
      standbyPowerOn: 0.8,
      mainsVoltage: 230,
    };
    expect(belongsToComparison(plug, "zigbee-vs-wifi")).toBe(true);
    for (const variant of [
      { ...plug, mainsVoltage: 120 },
      { ...plug, standbyPowerEstimated: true },
      { ...plug, measureDescription: "Manually measured. Copied from LOM001" },
      { ...plug, manufacturer: { ...plug.manufacturer, dirName: "tasmota" } },
      { ...plug, deviceSpecs: { ...plug.deviceSpecs, connectivity: ["zigbee", "wifi"] } },
      { ...plug, deviceSpecs: { formFactor: "plug" } },
    ] as PowerProfile[])
      expect(belongsToComparison(variant, "zigbee-vs-wifi")).toBe(false);
  });
});
