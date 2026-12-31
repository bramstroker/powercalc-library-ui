import { describe, expect, it } from "vitest";

import {
  discoveryDimensions,
  groupCounts,
  healthDimensions,
  matchStats,
  outcomePath,
} from "./counts";

describe("report counts", () => {
  it("uses only assessed candidates when calculating the match rate", () => {
    expect(
      matchStats({
        already_known: 20,
        flows_initiated: 4,
        no_profile_match: 6,
        low_priority_integration: 200,
        no_model_info: 150,
        errors: 5,
      }),
    ).toEqual({ matched: 24, assessed: 30, rate: 0.8 });
    expect(matchStats({ errors: 12 }).rate).toBeNull();
    expect(matchStats({ no_profile_match: 12 }).rate).toBe(0);
  });

  it("keeps outcomes separate from other dimensions and ignores empty counters", () => {
    const rows = [
      { dimension: "by_sensor_state", key_name: "available", count: 10 },
      { dimension: "by_source_state", key_name: "available", count: 5 },
      { dimension: "by_sensor_state", key_name: "available", count: 20 },
      { dimension: "by_repair_type", key_name: "missing_entity", count: 0 },
      { dimension: "by_discovery_entity", key_name: "errors", count: 3 },
      { dimension: "by_source_domain", key_name: "sensor", count: 100 },
    ];
    expect(groupCounts(rows, healthDimensions)).toEqual({
      by_sensor_state: { available: 30 },
      by_source_state: { available: 5 },
    });
    expect(groupCounts(rows, discoveryDimensions)).toEqual({ by_discovery_entity: { errors: 3 } });
    expect(outcomePath("by_source_domain")).toBeUndefined();
    for (const key of discoveryDimensions) expect(outcomePath(key)).toBe("/analytics/discovery");
    for (const key of healthDimensions) expect(outcomePath(key)).toBe("/analytics/sensor-health");
  });
});
