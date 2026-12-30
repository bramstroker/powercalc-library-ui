import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Button, Typography, Box, Paper, useMediaQuery, useTheme } from "@mui/material";
import { blue } from "@mui/material/colors";
import { BarChart } from "@mui/x-charts/BarChart";
import React from "react";

import type { SensorStats } from "../../../api/analytics.api";
import { getSensorDimension, sensorDimensionTitle } from "../../../config/sensorDimensions.mjs";
import { RankingTable } from "../../shared/RankingTable";
import { AnalyticsHeader } from "../AnalyticsHeader";

import { MetricsSelect } from "./MetricsSelect";
import { sensorCategoryLabel } from "./sensorCategoryLabel";
import type { MetricKey } from "./sensorMetric";
import { SensorMetricContext } from "./SensorMetricContext";

interface DimensionDetailViewProps {
  dimension: string;
  data: SensorStats[];
  metric: MetricKey;
  onBack: () => void;
  onMetricChange: (metric: MetricKey) => void;
}

const BAR_HEIGHT = 36; // px per bar (tweak to taste)
const CHART_PADDING = 40; // top + bottom breathing room

export const SensorDimensionDetailView = ({
  dimension,
  data,
  metric,
  onBack,
  onMetricChange,
}: DimensionDetailViewProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const sortedData = React.useMemo(() => {
    return [...data].sort((a, b) => {
      const av = (a[metric] as number | undefined) ?? 0;
      const bv = (b[metric] as number | undefined) ?? 0;
      if (bv !== av) return bv - av;
      return String(a.key_name).localeCompare(String(b.key_name));
    });
  }, [data, metric]);

  const chartData = React.useMemo(
    () =>
      sortedData.map((item) => ({
        key: sensorCategoryLabel(item.key_name),
        value: (item[metric] as number | undefined) ?? 0,
      })),
    [sortedData, metric],
  );

  const formattedDimension = React.useMemo(() => sensorDimensionTitle(dimension), [dimension]);

  const chartHeight = chartData.length * BAR_HEIGHT + CHART_PADDING;

  return (
    <>
      <AnalyticsHeader
        title={formattedDimension}
        description={getSensorDimension(dimension)?.description ?? "Sensor usage by category"}
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Sensor usage", to: `/analytics/sensor-dimensions?metric=${metric}` },
          { label: formattedDimension },
        ]}
        filterSection={
          <>
            <Button
              size="small"
              sx={{ textTransform: "none" }}
              startIcon={<ArrowBackIcon />}
              onClick={onBack}
            >
              Back to overview
            </Button>
            <MetricsSelect value={metric} onChange={onMetricChange} />
          </>
        }
      />
      <SensorMetricContext metric={metric} />
      <Paper variant="outlined" sx={{ borderRadius: 2, p: { xs: 1, sm: 2 }, mb: 2 }}>
        {chartData.length === 0 ? (
          <Box
            sx={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography variant="body1" color="text.secondary">
              No data available for {formattedDimension.toLowerCase()}
            </Typography>
          </Box>
        ) : (
          <BarChart
            dataset={chartData}
            height={chartHeight}
            margin={{ left: 0, right: 22, top: 20, bottom: 0 }}
            yAxis={[
              {
                scaleType: "band",
                dataKey: "key",
                width: isMobile ? 96 : 140,
              },
            ]}
            xAxis={[
              {
                valueFormatter: (v: number) =>
                  metric === "percentage" ? `${v}%` : v.toLocaleString(),
                ...(metric === "percentage" && { min: 0, max: 100 }),
              },
            ]}
            series={[
              {
                dataKey: "value",
                valueFormatter: (v: number | null) =>
                  metric === "percentage" ? `${v?.toFixed(2)}%` : (v ?? 0).toLocaleString(),
              },
            ]}
            layout="horizontal"
            colors={[blue[600]]}
            grid={{ vertical: true }}
          />
        )}
      </Paper>
      {chartData.length > 0 && (
        <RankingTable
          title={`${formattedDimension} sensor usage`}
          showRank={false}
          nameLabel="Type"
          countLabel="Installations"
          shareLabel="Share of sample"
          secondaryCountLabel="Sensors"
          rows={sortedData.map((item) => ({
            id: item.key_name,
            name: sensorCategoryLabel(item.key_name),
            count: item.installation_count.toLocaleString(),
            share: `${item.percentage}%`,
            secondaryCount: item.count.toLocaleString(),
          }))}
        />
      )}
    </>
  );
};
