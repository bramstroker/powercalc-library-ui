import { describe, expect, it } from "vitest";

import { compareDailyUse, medianWatts, peers, rows, sample } from "./bulbStudy";
import { annualKwh } from "./energy";
import { profilePath } from "./urlSlugs.mjs";

describe("December 2026 smart bulb study", () => {
  it("accounts for every profile, including excluded pairs with a shared barcode", () => {
    expect(new Set(rows.map(({ path }) => path)).size).toBe(231);
    expect(rows.every((r) => profilePath(r.brand, r.model) === r.path)).toBe(true);
    const counts = new Map<string, number>();
    const shared = new Map<string, number>();
    for (const { analysis, sharedBarcode } of rows) {
      counts.set(analysis, (counts.get(analysis) ?? 0) + 1);
      if (analysis === "shared_barcode") {
        expect(sharedBarcode).toMatch(/^\d+$/u);
        shared.set(sharedBarcode, (shared.get(sharedBarcode) ?? 0) + 1);
      }
    }
    expect(Object.fromEntries(counts)).toEqual({
      included: 200,
      shared_barcode: 6,
      estimated: 18,
      unknown_voltage: 2,
      variants: 3,
      linked: 2,
    });
    expect([...shared.values()]).toEqual([2, 2, 2]);
  });

  it("reproduces the headline and the annual standby examples", () => {
    expect(sample.filter((r) => r.voltage === 230)).toHaveLength(154);
    expect(sample.filter((r) => r.voltage === 120)).toHaveLength(46);
    expect(medianWatts).toBe(0.31);
    expect(annualKwh(medianWatts, 20)).toBeCloseTo(2.26);
    expect(annualKwh(10 * medianWatts, 20)).toBeCloseTo(22.63);
    expect(peers).toHaveLength(38);
    const watts = peers.map((r) => r.standby);
    expect(Math.max(...watts)).toBe(0.9);
    expect(Math.min(...watts)).toBe(0.11);
    expect(annualKwh(Math.max(...watts) - Math.min(...watts), 20)).toBeCloseTo(5.77);
  });

  it("compares each bulb to itself, preserving ties and skipping the missing maximum", () => {
    expect(peers.find((r) => r.model === "LTA004")).toMatchObject({ standby: 0.3, peak: 6.9 });
    expect(sample.filter((r) => r.peak === null)).toHaveLength(1);
    expect(compareDailyUse(15)).toEqual({ standby: 192, equal: 0, lit: 7, total: 199 });
    expect(compareDailyUse(30).standby).toBe(165);
    expect(compareDailyUse(60)).toEqual({ standby: 80, equal: 2, lit: 117, total: 199 });
    expect(compareDailyUse(120)).toEqual({ standby: 19, equal: 1, lit: 179, total: 199 });
    expect(compareDailyUse(240).standby).toBe(1);
  });
});
