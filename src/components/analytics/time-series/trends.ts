import type { TimeseriesPoint } from "../../../api/analytics.api";

export const trendMetrics = [
  {
    value: "install_date",
    label: "New installations",
    description: "Grouped by the date Powercalc was installed (UTC).",
  },
  {
    value: "optin_date",
    label: "New opt-ins",
    description: "Grouped by the date each installation first reported to Powercalc (UTC).",
  },
  {
    value: "sensors",
    label: "Net sensor change",
    description:
      "Change in the reported sensor total per period (UTC). A negative value means fewer sensors were reported.",
  },
];

export const firstTrendDate = "2024-01-01";

// Aggregate after slicing the daily data so boundary weeks and months stay within the selection.
export const groupTrend = (
  points: TimeseriesPoint[],
  from: Date,
  to: Date,
  grouping: "day" | "week" | "month",
) => {
  const values = new Map(points.map(({ ts, value }) => [ts, value]));
  const series: { date: string; count: number | null }[] = [];
  let reported = 0;
  let days = 0;
  let total = 0;
  for (const day = new Date(from); day <= to; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    if (
      !series.length ||
      grouping === "day" ||
      (grouping === "week" ? day.getUTCDay() === 1 : day.getUTCDate() === 1)
    ) {
      series.push({ date, count: null });
    }
    days++;
    const value = values.get(date);
    if (value == null) continue;
    const bucket = series[series.length - 1];
    bucket.count = (bucket.count ?? 0) + value;
    total += value;
    reported++;
  }
  return { series, reported, days, total };
};
