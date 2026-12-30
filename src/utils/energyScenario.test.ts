import { describe, expect, it } from "vitest";

import { dailyHours, dailySchedule, formatEnergy, withPlugHours } from "./energyScenario";

describe("daily energy estimates", () => {
  it.each([
    [0, "1.49 kWh", "0.42"],
    [8, "2.34 kWh", "0.65"],
    [24, "4.03 kWh", "1.13"],
  ])("keeps full precision until displaying an Aqara plug at %i hours", (hours, energy, cost) => {
    const result = dailySchedule(0.17, 0.46, hours)!;
    expect(formatEnergy(result.total)).toEqual(energy);
    expect((result.total * 0.28).toFixed(2)).toEqual(cost);
    expect(result.active + result.idle).toEqual(result.total);
  });

  it("uses both states for every device and never treats an absent reading as zero", () => {
    expect(dailySchedule(undefined, 9, 8)).toBeNull();
    expect(dailySchedule(0.2, undefined, 0.5)).toBeNull();
    expect(dailySchedule(undefined, 0, 24)?.total).toBe(0);
    expect(dailySchedule(0, undefined, 0)?.total).toBe(0);
    expect(dailySchedule(0.33, 2, 8, 3)?.total).toBeCloseTo((0.33 * 16 + 2 * 8) * 3 * 0.365);
    expect(dailySchedule(0, 1, 25)).toBeNull();
    expect(formatEnergy(0.001)).toBe("< 0.01 kWh");
  });

  it.each(["-1", "25", "24.5", "00", "1.25", "0.1", "1e1", "", "bad"])(
    "ignores invalid hours %s",
    (value) => {
      expect(dailyHours(new URLSearchParams({ hours: value }), 8)).toBe(8);
    },
  );
  it.each([0, 0.5, 8, 23.5, 24])("preserves %s hours and filters", (h) => {
    const path = withPlugHours("/compare/smart-plugs?q=S31&hours=10&sort=device", h);
    const params = new URL(path, "https://library.powercalc.nl").searchParams;
    expect(dailyHours(params)).toEqual(h);
    expect(params.has("hours")).toBe(h !== 24);
    expect(params.get("q")).toEqual("S31");
    expect(params.get("sort")).toEqual("device");
  });
});
