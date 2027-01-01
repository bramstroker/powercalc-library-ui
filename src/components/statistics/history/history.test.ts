import { describe, expect, it } from "vitest";

import {
  adoption,
  fourWeekAverage,
  metricSlug,
  monthRange,
  recentRange,
  seriesValues,
  validRelease,
} from "./history";

const today = new Date("2027-01-01T22:00:00Z");
describe("project history", () => {
  it("selects only completed UTC months and uses the previous month as baseline", () => {
    const { years, period } = monthRange(today, "invalid");
    expect(years[0]).toBe("2026");
    expect(period.previous).toBe("2025-12-01");
    expect(period.dates).toHaveLength(12);
    expect(period.dates.at(-1)).toBe("2026-12-01");
    expect(monthRange(today, "all").period.dates[0]).toBe("2021-06-01");
    expect(monthRange(new Date("2026-03-31"), "2026").period.dates).toEqual([
      "2026-01-01",
      "2026-02-01",
    ]);
    expect(monthRange(today, "2024").period.dates).toHaveLength(12);
  });
  it("ends at yesterday or the previous Monday bucket", () => {
    expect(recentRange(today, "week", 2).dates).toEqual(["2026-12-14", "2026-12-21"]);
    expect(recentRange(new Date("2024-03-01"), "day", 1).dates).toEqual(["2024-02-29"]);
  });
  it("requires four complete weekly observations for an average", () => {
    expect(fourWeekAverage([31, 0, 1, 2, 4])).toBe(1.75);
    expect(fourWeekAverage([null, 1, 2, 4])).toBeNull();
    expect(fourWeekAverage([1, 2, 4])).toBeNull();
  });
  it("keeps a measured zero, gaps and decreases distinct", () => {
    const range = recentRange(today, "day", 3);
    const points = [
      { ts: range.previous, value: 8 },
      { ts: range.dates[0], value: 9 },
      { ts: range.dates[2], value: 0 },
    ];
    expect(seriesValues(points, range, "last")).toMatchObject({
      value: 0,
      change: -8,
      reported: 2,
      values: [9, null, 0],
    });
    expect(seriesValues(points, range, "sum")).toMatchObject({ value: 9, change: null });
    expect(seriesValues(points.slice(0, 2), range, "last")).toMatchObject({
      value: 9,
      change: null,
    });
    expect(seriesValues([], range, "sum").value).toBeNull();
  });
  it("compares releases by observation age with same-day denominators, without filling gaps", () => {
    const points = [
      { ts: "2026-12-27", value: 0 },
      { ts: "2026-12-28", value: 10 },
      { ts: "2026-12-29", value: 12 },
      { ts: "2026-12-31", value: 15 },
      { ts: "2027-01-01", value: 16 },
    ];
    const curve = adoption(
      points,
      points.map((p, i) => ({ ...p, value: [1, 20, 0, 20, 20][i] })),
      today,
    );
    expect(curve?.first).toBe("2026-12-28");
    expect(curve?.values.slice(0, 5)).toEqual([50, null, null, 75, null]);
    expect(adoption([], points, today)).toBeNull();
    expect(adoption(points.slice(-1), points, today)).toBeNull();
  });
  it("preserves exact version labels and matches the API slug format", () => {
    expect(metricSlug(" ACME + Co. ")).toBe("acme_co");
    expect(metricSlug("v1.28.0")).toBe("v1_28_0");
    expect(metricSlug("1.28.0")).toBe("1_28_0");
    expect(validRelease("v1.28.0")).toBe(true);
    expect(validRelease("v1.28")).toBe(false);
  });
});
