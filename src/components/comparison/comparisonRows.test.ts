import { describe, expect, it } from "vitest";

import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";

import { comparisonEnergy, comparisonRows } from "./comparisonRows";

const lamp = {
  colorModes: [] as PowerProfile["colorModes"],
  deviceType: DeviceType.LIGHT,
  calculationStrategy: CalculationStrategy.LUT,
  standbyPower: 0.5,
  maxPower: 10,
  subProfileCount: 0,
} as PowerProfile;

describe("comparison estimates", () => {
  it("uses the same hours for peak power and switch electronics, excluding connected loads", () => {
    const plug = {
      ...lamp,
      deviceType: DeviceType.SMART_SWITCH,
      standbyPowerOn: 1,
      maxPower: 2300,
    };
    expect(comparisonEnergy(lamp, 4).kwh).toBeCloseTo(18.25);
    expect(comparisonEnergy(plug, 4).kwh).toBeCloseTo(5.11);
  });

  it("keeps measured zero distinct from a missing state", () => {
    const idle = { ...lamp, maxPower: null };
    expect(comparisonEnergy(idle, 0).kwh).toBeCloseTo(4.38);
    expect(comparisonEnergy(idle, 0.5).kwh).toBeNull();
    expect(comparisonEnergy({ ...lamp, standbyPower: 0 }, 4).kwh).toBeCloseTo(14.6);
    expect(comparisonEnergy({ ...lamp, standbyPower: null }, 4).kwh).toBeNull();
    expect(comparisonEnergy({ ...lamp, standbyPower: null }, 24).kwh).toBeCloseTo(87.6);
    expect(comparisonEnergy({ ...idle, standbyPower: null }, 0).basis).toBeNull();
  });

  it("does not apply the daily schedule twice to averages or constant loads", () => {
    const fixed = {
      ...lamp,
      calculationStrategy: CalculationStrategy.FIXED,
      standbyPower: null,
      powerRange: { min: 2, max: 2 },
    };
    for (const profile of [fixed, { ...lamp, typicalPower: 2 }]) {
      for (const hours of [0, 4, 24]) {
        expect(comparisonEnergy(profile, hours)).toMatchObject({ kwh: 17.52, scheduled: false });
      }
    }
  });

  it("compares unordered specs, uses rated watts for efficiency and dates the measurements", () => {
    const { sections } = comparisonRows(
      [
        {
          ...lamp,
          deviceSpecs: { connectivity: ["wifi", "zigbee"], lumens: 800, ratedPower: 8 },
          measurementUpdatedAt: new Date("2026-03-02T23:00:00Z"),
        },
        { ...lamp, deviceSpecs: { connectivity: ["zigbee", "wifi"], lumens: 800 } },
      ],
      4,
      String,
    );
    const rows = sections.flatMap((section) => section.rows);
    expect(rows.find((r) => r.label === "Connectivity")?.different).toBe(false);
    expect(rows.find((r) => r.label === "Rated efficiency")).toMatchObject({
      values: ["100.0 lm/W", "—"],
      different: true,
    });
    expect(rows.find((r) => r.label === "Measurements updated")?.values).toEqual([
      "Mar 2, 2026",
      "—",
    ]);
    expect(rows.find((r) => r.label === "Maximum load")).toBeUndefined();
  });
});
