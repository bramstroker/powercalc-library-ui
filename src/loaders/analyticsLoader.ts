import { dehydrate, hashKey, type FetchQueryOptions, type QueryKey } from "@tanstack/react-query";

import { trendMetrics } from "../components/analytics/time-series/trends";
import { historyStart, projectMetrics } from "../components/statistics/history/history";
import { overviewQueries } from "../components/statistics/history/overviewQueries";
import {
  analyticsCountriesQuery,
  analyticsTimeSeriesQuery,
  analyticsVersionsQuery,
  dailySummaryQuery,
  sensorDimensionsQuery,
} from "../queries/analytics.query";
import { analyticsDates } from "../queries/analyticsDates";
import { browseLibraryQuery } from "../queries/library.query";
import { queryClient } from "../queryClient";

type Report =
  | "statistics"
  | "overview"
  | "sensors"
  | "installations"
  | "time-series"
  | "profiles"
  | keyof typeof projectMetrics;

// The prerenderer shares its query client across routes. Only serialize the queries
// that supplied this report's HTML, never the entire build cache.
export const analyticsLoader = (report: Report) => async () => {
  const dates = analyticsDates();
  const { start, fromUTC, toUTC } = dates;
  const keys = new Set<string>();
  const requests: Promise<unknown>[] = [];
  const load = <T, K extends QueryKey>(
    query: FetchQueryOptions<T, Error, T, K>,
    mode: "required" | "optional" = "required",
  ) => {
    keys.add(hashKey(query.queryKey));
    // A missing trend must not prevent the rest of the report from rendering.
    if (mode === "optional") requests.push(queryClient.prefetchQuery(query));
    else requests.push(queryClient.ensureQueryData(query));
  };
  if (report === "statistics") {
    load(dailySummaryQuery(), "optional");
    for (const query of overviewQueries(dates.today)) load(query, "optional");
  } else if (
    report === "growth" ||
    report === "activity" ||
    report === "contributions" ||
    report === "coverage"
  ) {
    for (const metric of projectMetrics[report])
      load(analyticsTimeSeriesQuery(metric, "month", "UTC", historyStart, dates.today), "optional");
  } else load(dailySummaryQuery());
  if (report === "sensors") load(sensorDimensionsQuery());
  if (report === "installations") {
    load(analyticsVersionsQuery());
    load(analyticsCountriesQuery());
    for (const metric of ["optin_date", "sensors"])
      load(analyticsTimeSeriesQuery(metric, "day", "UTC", fromUTC, toUTC), "optional");
  }
  if (report === "time-series")
    for (const { value } of trendMetrics)
      load(analyticsTimeSeriesQuery(value, "day", "UTC", start, toUTC), "optional");
  const names: Record<string, string> = {};
  if (report === "profiles") {
    const { manufacturers } = await queryClient.ensureQueryData(browseLibraryQuery());
    for (const manufacturer of manufacturers) names[manufacturer.dir_name] = manufacturer.full_name;
  }
  await Promise.all(requests);
  const state = dehydrate(queryClient, {
    shouldDehydrateQuery: (query) => keys.has(query.queryHash),
  });
  // A static snapshot is useful for the first paint only. Mark it stale so observers
  // refresh in the background without replacing newer data on client navigation.
  if (import.meta.env.SSR)
    for (const query of state.queries) query.state = { ...query.state, dataUpdatedAt: 1 };
  return { state, dates, names };
};
