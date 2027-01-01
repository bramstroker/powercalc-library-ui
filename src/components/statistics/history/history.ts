import type { TimeseriesPoint } from "../../../api/analytics.api";
import { addUTCDays } from "../../../queries/analyticsDates";

export const projectMetrics = {
  growth: ["library_profiles", "library_manufacturers", "marketplace_installs"],
  contributions: ["library_authors"],
  coverage: [],
  activity: [
    "github_prs_opened",
    "github_prs_merged",
    "github_commits",
    "github_releases",
    "github_prereleases",
    "github_stars",
    "contributors",
    "github_forks_created",
  ],
};

export const historyStart = new Date("2021-05-31");
export type Period = { bucket: "day" | "week" | "month"; dates: string[]; previous: string };
export const isoDay = (day: Date) => day.toISOString().slice(0, 10);

const month = (year: number, index: number) => new Date(Date.UTC(year, index, 1));

export const monthRange = (today: Date, selection: string | null) => {
  const cutoff = month(today.getUTCFullYear(), today.getUTCMonth());
  const lastYear = addUTCDays(cutoff, -1).getUTCFullYear();
  const years = Array.from({ length: Math.max(0, lastYear - 2020) }, (_, i) =>
    String(lastYear - i),
  );
  const value =
    selection === "all" || (selection && years.includes(selection)) ? selection : "recent";
  const start =
    value === "all"
      ? new Date("2021-06-01")
      : value === "recent"
        ? month(today.getUTCFullYear() - 1, today.getUTCMonth())
        : month(Number(value), 0);
  const dates: string[] = [];
  for (
    let d = start;
    d < cutoff && (value === "recent" || value === "all" || d.getUTCFullYear() === Number(value));
    d = month(d.getUTCFullYear(), d.getUTCMonth() + 1)
  )
    dates.push(isoDay(d));
  const period: Period = {
    bucket: "month",
    dates,
    previous: isoDay(month(start.getUTCFullYear(), start.getUTCMonth() - 1)),
  };
  return { years, value, period };
};

export const recentRange = (today: Date, bucket: "day" | "week", size: number): Period => {
  const step = bucket === "day" ? 1 : 7;
  const end = bucket === "day" ? today : addUTCDays(today, -((today.getUTCDay() + 6) % 7));
  return {
    bucket,
    previous: isoDay(addUTCDays(end, -(size + 1) * step)),
    dates: Array.from({ length: size }, (_, i) => isoDay(addUTCDays(end, (i - size) * step))),
  };
};

export const fourWeekAverage = (values: (number | null)[]) => {
  const recent = values.slice(-4);
  if (recent.length < 4 || !recent.every((n): n is number => n !== null)) return null;
  return recent.reduce((total, n) => total + n, 0) / 4;
};

export const seriesValues = (points: TimeseriesPoint[], period: Period, kind: "last" | "sum") => {
  const byDate = new Map(points.map(({ ts, value }) => [ts, value]));
  const values = period.dates.map((day) => byDate.get(day) ?? null);
  const reported = values.filter((v): v is number => v !== null);
  const before = byDate.get(period.previous);
  const lastIndex = values.findLastIndex((v) => v !== null);
  const latest = values[lastIndex];
  return {
    values,
    reported: reported.length,
    average: period.bucket === "week" && kind === "sum" ? fourWeekAverage(values) : null,
    value: !reported.length ? null : kind === "sum" ? reported.reduce((a, b) => a + b, 0) : latest,
    lastDate: period.dates[lastIndex],
    change:
      kind === "last" && before != null && latest != null && lastIndex === values.length - 1
        ? latest - before
        : null,
  };
};

export const metricSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
export const validRelease = (s: string) => /^v?\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(s);

export const adoption = (points: TimeseriesPoint[], totals: TimeseriesPoint[], today: Date) => {
  const first = points.find((p) => p.value > 0 && p.ts < isoDay(today))?.ts;
  if (!first) return null;
  const byDay = new Map(points.map((p) => [p.ts, p.value]));
  const market = new Map(totals.map((p) => [p.ts, p.value]));
  const values = Array.from({ length: 31 }, (_, i) => {
    const day = isoDay(addUTCDays(new Date(first), i));
    const n = byDay.get(day),
      total = market.get(day);
    return day < isoDay(today) && n != null && total && n <= total ? (100 * n) / total : null;
  });
  return { first, values };
};
