import type { SensorStats } from "../../../api/analytics.api";

export const discoveryPhases = [
  ["by_discovery_entity", "Entities"],
  ["by_discovery_device", "Devices"],
  ["by_discovery_config_entry", "Configuration entries"],
] as const;

export const discoveryDimensions = [
  ...discoveryPhases.map(([key]) => key),
  "by_discovery_decision",
];
export const healthDimensions = [
  "by_sensor_state",
  "by_source_state",
  "by_config_entry_state",
  "by_repair_type",
  "by_profile_download",
];

export const outcomePath = (dimension: string) => {
  if (discoveryDimensions.includes(dimension)) return "/analytics/discovery";
  if (healthDimensions.includes(dimension)) return "/analytics/sensor-health";
  return undefined;
};

export type Counts = Record<string, number>;
export type ReportCounts = Record<string, Counts>;

// The API percentage measures installations, while these distributions count events or states.
export const groupCounts = (
  data: Pick<SensorStats, "dimension" | "key_name" | "count">[],
  dimensions: string[],
): ReportCounts => {
  const groups: ReportCounts = Object.create(null);
  for (const { dimension, key_name, count } of data) {
    if (!dimensions.includes(dimension) || count <= 0) continue;
    const counts = (groups[dimension] ??= Object.create(null));
    counts[key_name] = (counts[key_name] ?? 0) + count;
  }
  return groups;
};

export const matchStats = (counts: Counts) => {
  const matched = (counts.already_known ?? 0) + (counts.flows_initiated ?? 0);
  const assessed = matched + (counts.no_profile_match ?? 0);
  return { matched, assessed, rate: assessed ? matched / assessed : null };
};

export const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 2,
});
