import { queryOptions } from "@tanstack/react-query";

import {
  fetchConfigurationStats,
  fetchCountries,
  fetchFlags,
  fetchGroupSizes,
  fetchLanguages,
  fetchMissingProfiles,
  fetchProfiles,
  fetchRepairResolution,
  fetchSensors,
  fetchSummary,
  fetchTimeseries,
  fetchVersions,
  type TimeseriesResponse,
} from "../api/analytics.api";

const ANALYTICS_QUERY_ROOT = ["analytics"] as const;
const DAILY_STALE_TIME_MS = 24 * 60 * 60 * 1000;

const dateKey = (date: Date) => date.toISOString().slice(0, 10);

export const analyticsQueryKeys = {
  summary: [...ANALYTICS_QUERY_ROOT, "summary"] as const,
  repairResolution: [...ANALYTICS_QUERY_ROOT, "repair-resolution"] as const,
  sensorDimensions: [...ANALYTICS_QUERY_ROOT, "sensor-dimensions"] as const,
  missingProfiles: [...ANALYTICS_QUERY_ROOT, "missing-profiles"] as const,
  configurationStats: [...ANALYTICS_QUERY_ROOT, "configuration-stats"] as const,
  groupSizes: [...ANALYTICS_QUERY_ROOT, "group-sizes"] as const,
  languages: [...ANALYTICS_QUERY_ROOT, "languages"] as const,
  flags: [...ANALYTICS_QUERY_ROOT, "flags"] as const,
  profiles: [...ANALYTICS_QUERY_ROOT, "profiles"] as const,
  versions: [...ANALYTICS_QUERY_ROOT, "versions"] as const,
  countries: [...ANALYTICS_QUERY_ROOT, "countries"] as const,
  timeSeries: (metric: string, bucket: string, timezone: string, from: Date, to: Date) =>
    [
      ...ANALYTICS_QUERY_ROOT,
      "time-series",
      metric,
      bucket,
      timezone,
      dateKey(from),
      dateKey(to),
    ] as const,
};

export const dailySummaryQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.summary,
    queryFn: fetchSummary,
    staleTime: DAILY_STALE_TIME_MS,
  });

export const repairResolutionQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.repairResolution,
    queryFn: fetchRepairResolution,
    retry: false,
  });

export const sensorDimensionsQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.sensorDimensions,
    queryFn: fetchSensors,
  });

export const analyticsProfilesQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.profiles,
    queryFn: fetchProfiles,
  });

export const missingProfilesQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.missingProfiles,
    queryFn: fetchMissingProfiles,
  });

export const configurationStatsQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.configurationStats,
    queryFn: fetchConfigurationStats,
    retry: false,
  });

export const groupSizesQuery = () =>
  queryOptions({ queryKey: analyticsQueryKeys.groupSizes, queryFn: fetchGroupSizes, retry: false });

export const languagesQuery = () =>
  queryOptions({ queryKey: analyticsQueryKeys.languages, queryFn: fetchLanguages, retry: false });

export const flagsQuery = () =>
  queryOptions({ queryKey: analyticsQueryKeys.flags, queryFn: fetchFlags, retry: false });

export const analyticsVersionsQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.versions,
    queryFn: fetchVersions,
    staleTime: DAILY_STALE_TIME_MS,
  });

export const analyticsCountriesQuery = () =>
  queryOptions({
    queryKey: analyticsQueryKeys.countries,
    queryFn: fetchCountries,
    staleTime: DAILY_STALE_TIME_MS,
  });

export const analyticsTimeSeriesQuery = (
  metric: string,
  bucket: string,
  timezone: string,
  from: Date,
  to: Date,
) =>
  queryOptions({
    queryKey: analyticsQueryKeys.timeSeries(metric, bucket, timezone, from, to),
    queryFn: () => fetchTimeseries(metric, bucket, timezone, from, to),
    select: (data: TimeseriesResponse) => data.series.find((s) => s.name === metric)?.points ?? [],
    retry: false,
  });
