import { API_ENDPOINTS } from "../config/api";

export interface ConfigurationStat {
  prop: "config_entry_count" | "custom_profile_count";
  installation_count: number;
  avg_value: number;
  p50_value: number;
  p90_value: number;
  p95_value: number;
}

export interface GroupSize {
  group_size: number;
  count: number;
}

export interface LanguageStats {
  language_code: string;
  installation_count: number;
  percentage: number;
}

export interface RepairComparison {
  days: 1 | 3 | 7;
  captured_at: string;
  paired_installations: number;
  repairs_before: number;
  repairs_after: number;
  overlapping_repairs: number;
  affected_before: number;
  affected_after: number;
  affected_both: number;
}

export interface FeatureStats {
  flag: string;
  true_installations: number;
  false_installations: number;
  unknown_installations: number;
  total_installations: number;
}

const fetchReport = async <T>(url: string): Promise<T[]> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Could not load analytics report (HTTP ${response.status})`);
  return response.json();
};

export const fetchConfigurationStats = () =>
  fetchReport<ConfigurationStat>(API_ENDPOINTS.ANALYTICS_CONFIGURATION_STATS);
export const fetchGroupSizes = () => fetchReport<GroupSize>(API_ENDPOINTS.ANALYTICS_GROUP_SIZES);
export const fetchLanguages = () => fetchReport<LanguageStats>(API_ENDPOINTS.ANALYTICS_LANGUAGES);
export const fetchRepairResolution = () =>
  fetchReport<RepairComparison>(API_ENDPOINTS.ANALYTICS_REPAIR_RESOLUTION);
export const fetchFlags = () => fetchReport<FeatureStats>(API_ENDPOINTS.ANALYTICS_FLAGS);

export interface SensorStats {
  dimension: string;
  key_name: string;
  count: number;
  installation_count: number;
  percentage: number;
}

export interface Summary {
  sampled_installations: number;
  snapshots: number;
  marketplace_installs: number;
  github_stars: number;
  total_sensors: number;
  contributors: number;
}

export interface ProfileStats {
  manufacturer: string;
  model: string;
  count: number;
  installation_count: number;
  percentage: number;
}

export interface VersionInfo {
  version: string;
  installation_count: number;
  percentage: number;
}

export interface VersionStats {
  ha_versions: VersionInfo[];
  powercalc_versions: VersionInfo[];
}

export interface CountryStats {
  country_code: string;
  installation_count: number;
  percentage: number;
}

export const fetchSensors = async (): Promise<SensorStats[]> => {
  const res = await fetch(API_ENDPOINTS.ANALYTICS_SENSORS);
  if (!res.ok) throw new Error("Failed to fetch dimension counts");
  return res.json();
};

export const fetchSummary = async (): Promise<Summary> => {
  const res = await fetch(API_ENDPOINTS.ANALYTICS_SUMMARY);
  if (!res.ok) throw new Error("Failed to fetch dimension counts");
  return res.json();
};

export const fetchProfile = async (manufacturer: string, model: string): Promise<ProfileStats> => {
  const url = `${API_ENDPOINTS.ANALYTICS_PROFILES}/${encodeURIComponent(manufacturer)}/${encodeURIComponent(model)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error("Failed to fetch profile metrics");
  const data = await res.json();
  return {
    ...data,
    manufacturer: manufacturer,
    model: model,
  };
};

export const fetchProfiles = async (): Promise<ProfileStats[]> => {
  const url = `${API_ENDPOINTS.ANALYTICS_PROFILES}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error("Failed to fetch profile metrics");
  return res.json();
};

export type MissingProfile = Omit<ProfileStats, "percentage">;

export const fetchMissingProfiles = async (): Promise<MissingProfile[]> => {
  const res = await fetch(API_ENDPOINTS.ANALYTICS_MISSING_PROFILES, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error("Failed to fetch missing profiles");
  return res.json();
};

export const fetchVersions = async (): Promise<VersionStats> => {
  const res = await fetch(API_ENDPOINTS.ANALYTICS_VERSIONS);
  if (!res.ok) throw new Error("Failed to fetch versions data");
  return res.json();
};

export const fetchCountries = async (): Promise<CountryStats[]> => {
  const res = await fetch(API_ENDPOINTS.ANALYTICS_COUNTRIES);
  if (!res.ok) throw new Error("Failed to fetch versions data");
  return res.json();
};

export interface TimeseriesQuery {
  metric: string;
  bucket: string;
  timezone: string;
  from: Date;
  to: Date;
}

export interface TimeseriesPoint {
  ts: string;
  value: number;
}

export interface TimeseriesSeries {
  name: string;
  points: TimeseriesPoint[];
}

export interface TimeseriesResponse {
  query: TimeseriesQuery;
  series: TimeseriesSeries[];
}

export const fetchTimeseries = async (
  metric: string = "optin_date",
  bucket: string = "day",
  timezone: string = "UTC",
  from: Date = new Date("2024-01-01"),
  to: Date = new Date(),
): Promise<TimeseriesResponse> => {
  const url = new URL(API_ENDPOINTS.ANALYTICS_TIMESERIES);
  url.searchParams.append("metric", metric);
  url.searchParams.append("bucket", bucket);
  url.searchParams.append("timezone", timezone);
  url.searchParams.append("from", from.toISOString().split("T")[0]);
  url.searchParams.append("to", to.toISOString().split("T")[0]);

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error("Failed to fetch timeseries data");
  return res.json();
};
