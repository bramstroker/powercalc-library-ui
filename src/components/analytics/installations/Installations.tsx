import { FormControlLabel, Grid, Switch } from "@mui/material";
import { useQueries, useSuspenseQueries } from "@tanstack/react-query";
import React from "react";

import { useSummary } from "../../../hooks/useSummary";
import {
  analyticsCountriesQuery,
  analyticsTimeSeriesQuery,
  analyticsVersionsQuery,
} from "../../../queries/analytics.query";
import type { analyticsDates } from "../../../queries/analyticsDates";
import { numberFormat } from "../../../utils/formatters";
import { AnalyticsHeader } from "../AnalyticsHeader";
import { InstallationMetrics } from "../InstallationMetrics";
import { groupTrend } from "../time-series/trends";

import { rankedVersions } from "./breakdowns";
import { ConfigurationStats } from "./ConfigurationStats";
import { FeatureUsage } from "./FeatureUsage";
import { Languages } from "./Languages";
import { MetricTrend } from "./MetricTrend";
import { TopCountriesList } from "./TopCountriesList";
import { VersionChart } from "./VersionChart";

export const Installations = ({ dates }: { dates: ReturnType<typeof analyticsDates> }) => {
  const { data: summaryData } = useSummary();

  const { fromUTC, toUTC } = dates;

  const [{ data: versionsData }, { data: countriesData }] = useSuspenseQueries({
    queries: [analyticsVersionsQuery(), analyticsCountriesQuery()],
  });
  const [optinsData, sensorsData] = useQueries({
    queries: [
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

  const optins = groupTrend(optinsData.data ?? [], fromUTC, toUTC, "day");
  const sensors = groupTrend(sensorsData.data ?? [], fromUTC, toUTC, "day");
  const avgSensorsPerInstallation = summaryData.sampled_installations
    ? summaryData.total_sensors / summaryData.sampled_installations
    : null;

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
        breadcrumb="Installations"
      />

      <InstallationMetrics
        summary={summaryData}
        optInTrend={
          <MetricTrend
            detail={
              optins.reported
                ? `${numberFormat.format(optins.total)} new opt-ins in ${optins.days} days`
                : "No opt-in data"
            }
            metric="optin_date"
            data={optins.series}
            pending={optinsData.isPending}
            failed={optinsData.isError && !optinsData.data}
          />
        }
        sensorTrend={
          <MetricTrend
            detail={
              avgSensorsPerInstallation === null
                ? "No sensor average"
                : `${avgSensorsPerInstallation.toFixed(0)} per installation on average`
            }
            metric="sensors"
            data={sensors.series}
            pending={sensorsData.isPending}
            failed={sensorsData.isError && !sensorsData.data}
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
