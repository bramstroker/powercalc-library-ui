import { describe, expect, it } from "vitest";

import { groupDistribution, parseBinWidth } from "./distribution";

describe("group distribution", () => {
  const sizes = [
    { group_size: 51, count: 1 },
    { group_size: 5, count: 4 },
    { group_size: 1, count: 2 },
    { group_size: 2, count: 3 },
  ];

  it.each([1, 5, 10] as const)("weights the original sizes even when bin width is %i", (width) => {
    const report = groupDistribution(sizes, width);
    expect(report).toMatchObject({ total: 10, median: 3.5, mean: 7.9, p90: 5 });
    expect(report?.bins.reduce((n, bin) => n + bin.count, 0)).toBe(10);
    expect(sizes[0].group_size).toBe(51);
  });

  it("retains empty intervals and separates the open-ended bin", () => {
    const report = groupDistribution(
      [...sizes, { group_size: 50, count: 2 }, { group_size: 999, count: 5 }],
      5,
    );
    expect(report?.bins).toHaveLength(11);
    expect(report?.bins[0]).toEqual({ label: "1–5", count: 9 });
    expect(report?.bins[1]).toEqual({ label: "6–10", count: 0 });
    expect(report?.bins[9]).toEqual({ label: "46–50", count: 2 });
    expect(report?.bins[10]).toEqual({ label: "51+", count: 6 });
  });

  it("handles absent data, an odd sample and invalid widths", () => {
    expect(groupDistribution([], 1)).toBeNull();
    expect(groupDistribution([{ group_size: 3, count: 7 }], 1)).toMatchObject({
      median: 3,
      mean: 3,
      p90: 3,
    });
    expect(parseBinWidth("0")).toBe(1);
    expect(parseBinWidth("10")).toBe(10);
  });
});
