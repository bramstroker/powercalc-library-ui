import type { SensorStats } from "../../../api/analytics.api";

export const SENSOR_METRICS = ["installation_count", "count", "percentage"] as const;

export type MetricKey = (typeof SENSOR_METRICS)[number];

export const DEFAULT_METRIC: MetricKey = "installation_count";

export const isMetricKey = (value: string | null): value is MetricKey =>
  SENSOR_METRICS.some((metric) => metric === value);

export const parseMetricKey = (value: string | null): MetricKey =>
  isMetricKey(value) ? value : DEFAULT_METRIC;

export const rankedSensors = (data: SensorStats[], metric: MetricKey) => {
  const rows = [...data].sort(
    (a, b) => b[metric] - a[metric] || a.key_name.localeCompare(b.key_name, "en"),
  );
  const max = metric === "percentage" ? 100 : Math.max(1, rows[0]?.[metric] ?? 0);
  return { rows, max };
};
