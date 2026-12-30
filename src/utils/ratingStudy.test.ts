import { describe, expect, it } from "vitest";

import { annualKwh } from "./energy";
import { compareRatings, medianPercent, peers, rows, sample } from "./ratingStudy";
import { profilePath } from "./urlSlugs.mjs";

describe("November 2026 smart bulb wattage study", () => {
  it("preserves all profiles from the snapshot with the first reason for each exclusion", () => {
    expect(new Set(rows.map(({ path }) => path)).size).toBe(227);
    expect(rows.every((row) => row.path === profilePath(row.brand, row.model))).toBe(true);
    const counts = new Map<string, number>();
    for (const { analysis } of rows) counts.set(analysis, (counts.get(analysis) ?? 0) + 1);
    expect(Object.fromEntries(counts)).toEqual({
      included: 200,
      linked: 3,
      variants: 1,
      no_scripted_curve: 9,
      unknown_voltage: 2,
      missing_watts: 3,
      shared_barcode: 9,
    });
    expect(sample.filter((row) => row.voltage === 230)).toHaveLength(151);
    expect(sample.filter((row) => row.voltage === 120)).toHaveLength(49);
    expect(sample.every(({ rated, peak }) => rated > 0 && peak > 0)).toBe(true);
  });

  it("counts both boundaries as within the selected percentage", () => {
    expect(medianPercent).toBeCloseTo(99.24);
    expect(compareRatings(5)).toEqual({ below: 55, within: 111, above: 34 });
    expect(compareRatings(10)).toEqual({ below: 21, within: 165, above: 14 });
    expect(compareRatings(15)).toEqual({ below: 11, within: 180, above: 9 });
    expect(compareRatings(20)).toEqual({ below: 6, within: 189, above: 5 });
  });

  it("reproduces the 9 W example for three hours a day", () => {
    expect(peers).toHaveLength(16);
    const watts = peers.map(({ peak }) => peak);
    expect(Math.min(...watts)).toBe(6.9);
    expect(Math.max(...watts)).toBe(9.9);
    expect(annualKwh(Math.max(...watts) - Math.min(...watts), 3)).toBeCloseTo(3.285);
  });
});
