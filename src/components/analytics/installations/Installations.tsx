import { FormControlLabel, Grid, Switch } from "@mui/material";
import { useSuspenseQueries } from "@tanstack/react-query";
import React from "react";

import type { TimeseriesResponse } from "../../../api/analytics.api";
import { useSummary } from "../../../hooks/useSummary";
import {
  analyticsCountriesQuery,
  analyticsTimeSeriesQuery,
  analyticsVersionsQuery,
} from "../../../queries/analytics.query";
import { addUTCDays, type analyticsDates } from "../../../queries/analyticsDates";
import { numberFormat } from "../../../utils/formatters";
import { AnalyticsHeader } from "../AnalyticsHeader";
import { InstallationMetrics } from "../InstallationMetrics";

import { rankedVersions } from "./breakdowns";
import { ConfigurationStats } from "./ConfigurationStats";
import { FeatureUsage } from "./FeatureUsage";
import { Languages } from "./Languages";
import { MetricTrend } from "./MetricTrend";
import { TopCountriesList } from "./TopCountriesList";
import { VersionChart } from "./VersionChart";

type SparkPoint = { label: string; value: number };

const formatUTCDateKey = (d: Date) => {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const buildSparklineData = (
  response: TimeseriesResponse,
  metric: string,
  fromUTC: Date,
  toUTC: Date,
  locale = "en-US",
): SparkPoint[] => {
  const points = response.series.find((s) => s.name === metric)?.points ?? [];

  if (!points.length) return [];
  const map = new Map<string, number>();
  for (const p of points) {
    map.set(p.ts, p.value);
  }

  const result: SparkPoint[] = [];
  for (let d = new Date(fromUTC); d <= toUTC; d = addUTCDays(d, 1)) {
    const key = formatUTCDateKey(d);
    const label = d.toLocaleDateString(locale, { month: "short", day: "numeric", timeZone: "UTC" });
    result.push({ label, value: map.get(key) ?? 0 });
  }

  return result;
};

export const Installations = ({ dates }: { dates: ReturnType<typeof analyticsDates> }) => {
  const { data: summaryData } = useSummary();

  const { fromUTC, toUTC } = dates;

  const [
    { data: versionsData },
    { data: countriesData },
    { data: optinsData },
    { data: sensorsData },
  ] = useSuspenseQueries({
    queries: [
      analyticsVersionsQuery(),
      analyticsCountriesQuery(),
      analyticsTimeSeriesQuery("optin_date", "day", "UTC", fromUTC, toUTC),
      analyticsTimeSeriesQuery("sensors", "day", "UTC", fromUTC, toUTC),
    ],
  });

  const [patches, setPatches] = React.useState(false);
  const haVersions = rankedVersions(
    versionsData.ha_versions,
    patches,
    summaryData.sampled_installations,
  );
  const pcVersions = rankedVersions(
    versionsData.powercalc_versions,
    patches,
    summaryData.sampled_installations,
  );

  const optinsSeries = React.useMemo(
    () => buildSparklineData(optinsData, "optin_date", fromUTC, toUTC),
    [optinsData, fromUTC, toUTC],
  );

  const sensorsSeries = React.useMemo(
    () => buildSparklineData(sensorsData, "sensors", fromUTC, toUTC),
    [sensorsData, fromUTC, toUTC],
  );

  const avgSensorsPerInstallation = React.useMemo(() => {
    if (!summaryData.sampled_installations) {
      return 0;
    }
    return summaryData.total_sensors / summaryData.sampled_installations;
  }, [summaryData]);

  const optinsLastMonth = React.useMemo(() => {
    return optinsSeries.reduce((sum, point) => sum + point.value, 0);
  }, [optinsSeries]);

  return (
    <>
      <AnalyticsHeader
        title="Installation statistics"
        description="The lines show daily opt-ins and net sensor changes over the last 30 complete days (UTC). Bars show the share of installations. Stable releases are grouped by minor version by default."
        filterSection={
          <FormControlLabel
            control={
              <Switch checked={patches} onChange={(event) => setPatches(event.target.checked)} />
            }
            label="Show patch versions"
          />
        }
        showSampleSize={false}
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Installations" },
        ]}
      />

      <InstallationMetrics
        summary={summaryData}
        optInTrend={
          <MetricTrend
            detail={
              optinsSeries.length
                ? `${numberFormat.format(optinsLastMonth)} new opt-ins in 30 days`
                : "No opt-in data"
            }
            data={optinsSeries}
          />
        }
        sensorTrend={
          <MetricTrend
            detail={`${avgSensorsPerInstallation.toFixed(0)} per installation on average`}
            data={sensorsSeries}
          />
        }
      />
      <Grid container spacing={{ xs: 1.5, sm: 2 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <VersionChart title="Home Assistant versions" data={haVersions} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <VersionChart title="Powercalc versions" data={pcVersions} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <TopCountriesList data={countriesData} limit={10} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Languages />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <FeatureUsage />
        </Grid>
      </Grid>
      <ConfigurationStats />
    </>
  );
};
