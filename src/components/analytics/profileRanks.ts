import type { ProfileStats } from "../../api/analytics.api";

export const sensorsPerInstallation = (row: ProfileStats) =>
  row.installation_count > 0 ? row.count / row.installation_count : null;

export const formatAverage = (value: number | null) =>
  value == null
    ? "—"
    : value.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export const profileMetrics = {
  installations: "Installations",
  sensors: "Sensors",
  average: "Sensors per installation",
};

export type ProfileMetric = keyof typeof profileMetrics;
export const minimums = [1, 10, 50, 100, 500];

export const profileSelection = (params: URLSearchParams) => {
  const metric = params.get("rank");
  const minimum = Number(params.get("min"));
  return {
    metric: metric === "sensors" || metric === "average" ? metric : "installations",
    minimum: minimums.includes(minimum) ? minimum : 100,
  } as const;
};

export const rankProfiles = (rows: ProfileStats[], metric: ProfileMetric, minimum: number) =>
  rows
    .filter((row) => row.installation_count >= minimum)
    .map((row) => ({
      row,
      value:
        metric === "average"
          ? (sensorsPerInstallation(row) ?? 0)
          : metric === "sensors"
            ? row.count
            : row.installation_count,
    }))
    .sort(
      (a, b) =>
        b.value - a.value ||
        b.row.installation_count - a.row.installation_count ||
        a.row.manufacturer.localeCompare(b.row.manufacturer) ||
        a.row.model.localeCompare(b.row.model),
    );
