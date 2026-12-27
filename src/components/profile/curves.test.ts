import { describe, expect, it } from "vitest";

import { parseCurves, envelope } from "./curves";

describe("measured light curves", () => {
  it("groups brightness readings by temperature and preserves measured limits", () => {
    const curves = parseCurves(
      "bri,mired,watt\r\n255,400,9\r\n0,400,0.2\r\n0,200,0.3\r\n255,200,8",
    );
    expect(curves.map((c) => c.kelvin)).toEqual([2500, 5000]);
    expect(envelope(curves)).toEqual([
      { level: 0, min: 0.2, max: 0.3 },
      { level: 100, min: 8, max: 9 },
    ]);
  });
  it("preserves hue, saturation and named effects", () => {
    expect(parseCurves("bri,hue,sat,watt\n1,32768,255,1\n255,32768,255,2")[0]).toMatchObject({
      hue: 180,
      saturation: 100,
    });
    expect(parseCurves("effect,bri,watt\nCandle,1,1\nCandle,255,3")[0].name).toBe("Candle");
  });
  it("ignores invalid and incomplete samples instead of inventing watts", () => {
    expect(
      parseCurves("bri,watt\n0,0\n255,5\n10,\n20,-1\n300,2\n12,nan\n1,2,3")[0].samples,
    ).toEqual([
      { level: 0, watts: 0 },
      { level: 100, watts: 5 },
    ]);
    expect(parseCurves("bri,mired,watt\n1,0,4\n2,10,5")).toEqual([]);
    expect(parseCurves("unexpected,watt\n1,2\n2,4")).toEqual([]);
  });
});
