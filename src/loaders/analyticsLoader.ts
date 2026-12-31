import { dehydrate, hashKey, type FetchQueryOptions, type QueryKey } from "@tanstack/react-query";

import { trendMetrics } from "../components/analytics/time-series/trends";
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

type Report = "overview" | "sensors" | "installations" | "time-series" | "profiles";

// The prerenderer shares its query client across routes. Only serialize the queries
// that supplied this report's HTML, never the entire build cache.
export const analyticsLoader = (report: Report) => async () => {
  const dates = analyticsDates();
  const { start, fromUTC, toUTC } = dates;
  const keys = new Set<string>();
  const load = async <T, K extends QueryKey>(query: FetchQueryOptions<T, Error, T, K>) => {
    keys.add(hashKey(query.queryKey));
    await queryClient.ensureQueryData(query);
  };
  const requests = [load(dailySummaryQuery())];
  if (report === "sensors") requests.push(load(sensorDimensionsQuery()));
  if (report === "installations")
    requests.push(
      load(analyticsVersionsQuery()),
      load(analyticsCountriesQuery()),
      load(analyticsTimeSeriesQuery("optin_date", "day", "UTC", fromUTC, toUTC)),
      load(analyticsTimeSeriesQuery("sensors", "day", "UTC", fromUTC, toUTC)),
    );
  if (report === "time-series")
    for (const { value } of trendMetrics) {
      const query = analyticsTimeSeriesQuery(value, "day", "UTC", start, toUTC);
      keys.add(hashKey(query.queryKey));
      // A single unavailable trend should not prevent the others from rendering.
      requests.push(queryClient.prefetchQuery(query));
    }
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
