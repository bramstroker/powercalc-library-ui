import { describe, expect, it } from "vitest";

import { groupTrend } from "./trends";

describe("aligned usage trends", () => {
  const points = [
    { ts: "2026-12-29", value: 100 },
    { ts: "2026-12-31", value: 0 },
    { ts: "2027-01-01", value: -7 },
    { ts: "2027-01-03", value: 2 },
    { ts: "2027-01-05", value: 80 },
  ];
  const from = new Date("2026-12-30");
  const to = new Date("2027-01-04");

  it("preserves gaps, zeros and negative changes across UTC years", () => {
    const trend = groupTrend(points, from, to, "day");
    expect(trend).toMatchObject({ reported: 3, days: 6, total: -5 });
    expect(trend.series.map((p) => p.count)).toEqual([null, 0, -7, null, 2, null]);
  });

  it("starts a new week on Monday and clips both boundaries", () => {
    expect(groupTrend(points, from, to, "week").series).toEqual([
      { date: "2026-12-30", count: -5 },
      { date: "2027-01-04", count: null },
    ]);
  });

  it("only sums days with data in partial months", () => {
    expect(groupTrend(points, from, to, "month").series).toEqual([
      { date: "2026-12-30", count: 0 },
      { date: "2027-01-01", count: -5 },
    ]);
    expect(groupTrend([], to, to, "month").series).toEqual([{ date: "2027-01-04", count: null }]);
  });
});
