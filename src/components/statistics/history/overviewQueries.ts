import { analyticsTimeSeriesQuery } from "../../../queries/analytics.query";
import { addUTCDays } from "../../../queries/analyticsDates";

export const overviewKeys = [
  "library_profiles",
  "library_manufacturers",
  "library_authors",
  "github_stars",
] as const;
export const overviewQueries = (today: Date) =>
  overviewKeys.map((metric) =>
    analyticsTimeSeriesQuery(metric, "day", "UTC", addUTCDays(today, -91), addUTCDays(today, -1)),
  );
