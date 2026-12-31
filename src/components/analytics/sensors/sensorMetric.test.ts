import { describe, expect, it } from "vitest";

import { DEFAULT_METRIC, isMetricKey, parseMetricKey, rankedSensors } from "./sensorMetric";

describe("sensor metric parsing", () => {
  it.each(["installation_count", "count", "percentage"])("accepts %s", (metric) => {
    expect(isMetricKey(metric)).toBe(true);
    expect(parseMetricKey(metric)).toBe(metric);
  });

  it.each([null, "", "unknown", "installations"])("defaults invalid metric %s", (metric) => {
    expect(isMetricKey(metric)).toBe(false);
    expect(parseMetricKey(metric)).toBe(DEFAULT_METRIC);
  });
});

describe("sensor ranking", () => {
  const data = [
    {
      dimension: "by_source_domain",
      key_name: "light",
      count: 60,
      installation_count: 10,
      percentage: 20,
    },
    {
      dimension: "by_source_domain",
      key_name: "switch",
      count: 40,
      installation_count: 30,
      percentage: 60,
    },
  ];

  it("uses the highest selected count for each scale and keeps the inputs unchanged", () => {
    expect(rankedSensors(data, "installation_count")).toEqual({
      rows: [data[1], data[0]],
      max: 30,
    });
    expect(rankedSensors(data, "count")).toEqual({ rows: data, max: 60 });
    expect(rankedSensors(data, "percentage")).toEqual({ rows: [data[1], data[0]], max: 100 });
    expect(data[0].key_name).toBe("light");
  });

  it("keeps a valid scale for empty and zero-only reports", () => {
    expect(rankedSensors([], "count").max).toBe(1);
    expect(rankedSensors([{ ...data[0], count: 0 }], "count").max).toBe(1);
  });
});
