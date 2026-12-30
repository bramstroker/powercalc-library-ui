import { describe, expect, it } from "vitest";

import { annualKwh } from "./energy";
import { listeningSchedule, medianWatts, rows, sample, speakerUse } from "./speakerStudy";
import { profilePath } from "./urlSlugs.mjs";

describe("October 2026 smart speaker study", () => {
  it("accounts for every profile in the archive and keeps standalone speakers with paired readings", () => {
    expect(rows).toHaveLength(56);
    expect(new Set(rows.map(({ path }) => path)).size).toBe(rows.length);
    expect(rows.every((row) => row.path === profilePath(row.brand, row.model))).toBe(true);
    expect(rows.filter((row) => row.analysis === "form_factor")).toHaveLength(23);
    expect(rows.filter((row) => row.analysis === "unknown_voltage")).toHaveLength(2);
    expect(sample).toHaveLength(31);
    expect(
      sample.every((row) => row.form === "speaker" && row.playback > 0 && row.standby > 0),
    ).toBe(true);
    expect(sample.filter((row) => row.voltage === 230)).toHaveLength(26);
    expect(sample.filter((row) => row.voltage === 120)).toHaveLength(5);
  });

  it("reproduces the headline and computes the median across individual shares", () => {
    expect(medianWatts).toBe(2);
    expect(annualKwh(medianWatts, 22)).toBeCloseTo(16.06);
    expect(listeningSchedule(0)).toEqual({ moreInStandby: 31, standbyPercent: 100 });
    expect(listeningSchedule(2)).toEqual({ moreInStandby: 31, standbyPercent: 87 });
    expect(listeningSchedule(3)).toEqual({ moreInStandby: 29, standbyPercent: 81 });
    expect(listeningSchedule(12)).toEqual({ moreInStandby: 0, standbyPercent: 38 });
  });

  it("keeps the HomePod and Nest Mini examples tied to their own playback readings", () => {
    const homePod = sample.find((row) => row.model === "A2825")!;
    const nest = sample.find((row) => row.model === "H2C")!;
    expect(speakerUse(homePod, 2).total).toBeCloseTo(14.15);
    expect(speakerUse(nest, 2).total).toBeCloseTo(14.78);
    expect(speakerUse(homePod, 3).playback).toBeGreaterThan(speakerUse(homePod, 3).standby);
    expect(speakerUse(nest, 3).playback).toBeLessThan(speakerUse(nest, 3).standby);
  });
});
