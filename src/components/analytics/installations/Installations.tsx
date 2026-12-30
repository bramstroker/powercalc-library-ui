import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import SensorsIcon from "@mui/icons-material/Sensors";
import Grid from "@mui/material/Grid";
import { useSuspenseQueries } from "@tanstack/react-query";
import React from "react";

import type { TimeseriesResponse } from "../../../api/analytics.api";
import { useSummary } from "../../../hooks/useSummary";
import {
  analyticsCountriesQuery,
  analyticsTimeSeriesQuery,
  analyticsVersionsQuery,
} from "../../../queries/analytics.query";
import { numberFormat } from "../../../utils/formatters";
import { AnalyticsHeader } from "../AnalyticsHeader";

import { StatCard } from "./StatCard";
import { TopCountriesList } from "./TopCountriesList";
import { VersionChart } from "./VersionChart";

type SparkPoint = { label: string; value: number };

const startOfUTCDay = (d: Date) => {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const addUTCDays = (d: Date, days: number) => {
  const next = new Date(d);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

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
    map.set(p.ts.slice(0, 10), p.value);
  }

  const result: SparkPoint[] = [];
  for (let d = new Date(fromUTC); d <= toUTC; d = addUTCDays(d, 1)) {
    const key = formatUTCDateKey(d);
    const label = d.toLocaleDateString(locale, { month: "short", day: "numeric", timeZone: "UTC" });
    result.push({ label, value: map.get(key) ?? 0 });
  }

  return result;
};

export const Installations = () => {
  const { data: summaryData } = useSummary();

  const { fromUTC, toUTC } = React.useMemo(() => {
    const now = new Date();
    const to = startOfUTCDay(now);
    const from = addUTCDays(to, -29); // last 30 days including today
    return { fromUTC: from, toUTC: to };
  }, []);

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

  const haVersions = React.useMemo(() => versionsData.ha_versions.slice(0, 10), [versionsData]);
  const pcVersions = React.useMemo(
    () => versionsData.powercalc_versions.slice(0, 10),
    [versionsData],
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
        description="The lines show daily opt-ins and net sensor changes over 30 days. Each version chart shows up to 10 releases."
        showSampleSize={false}
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Installations" },
        ]}
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }}>
        <Grid size={6}>
          <StatCard
            icon={<HomeOutlinedIcon />}
            label="Installations"
            value={summaryData.sampled_installations}
            detail={
              optinsSeries.length
                ? `${numberFormat.format(optinsLastMonth)} new opt-ins in 30 days`
                : "No opt-in data"
            }
            data={optinsSeries}
          />
        </Grid>
        <Grid size={6}>
          <StatCard
            icon={<SensorsIcon />}
            label="Sensors"
            value={summaryData.total_sensors}
            detail={`${avgSensorsPerInstallation.toFixed(0)} per installation on average`}
            data={sensorsSeries}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <VersionChart title="Home Assistant versions" data={haVersions} color="#7986cb" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <VersionChart title="Powercalc versions" data={pcVersions} color="#f50057" />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <TopCountriesList data={countriesData} limit={10} />
        </Grid>
      </Grid>
    </>
  );
};
