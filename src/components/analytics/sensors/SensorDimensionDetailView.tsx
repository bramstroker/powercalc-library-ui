import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Button, Typography, Stack, Paper } from "@mui/material";

import type { SensorStats } from "../../../api/analytics.api";
import { getSensorDimension, sensorDimensionTitle } from "../../../config/sensorDimensions.mjs";
import { numberFormat } from "../../../utils/formatters";
import { RankingTable } from "../../shared/RankingTable";
import { AnalyticsHeader } from "../AnalyticsHeader";
import { DistributionBar } from "../DistributionBars";

import { DEFAULT_METRIC_OPTIONS, MetricsSelect } from "./MetricsSelect";
import { sensorCategoryLabel } from "./sensorCategoryLabel";
import { rankedSensors, type MetricKey } from "./sensorMetric";
import { SensorMetricContext } from "./SensorMetricContext";

interface DimensionDetailViewProps {
  dimension: string;
  data: SensorStats[];
  metric: MetricKey;
  onBack: () => void;
  onMetricChange: (metric: MetricKey) => void;
}

export const SensorDimensionDetailView = ({
  dimension,
  data,
  metric,
  onBack,
  onMetricChange,
}: DimensionDetailViewProps) => {
  const { rows, max } = rankedSensors(data, metric);
  const formattedDimension = sensorDimensionTitle(dimension);
  const info = getSensorDimension(dimension);
  const countLabel = info?.countLabel ?? "Sensors";

  return (
    <>
      <AnalyticsHeader
        title={formattedDimension}
        description={info?.description ?? "Sensor usage by category"}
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
            <MetricsSelect
              value={metric}
              onChange={onMetricChange}
              options={DEFAULT_METRIC_OPTIONS.map((option) =>
                option.value === "count" ? { ...option, label: countLabel } : option,
              )}
            />
          </>
        }
      />
      {rows.length > 0 && (
        <>
          <SensorMetricContext metric={metric} countDescription={info?.countDescription} />
          {info?.sampleNote && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {info.sampleNote}
            </Typography>
          )}
        </>
      )}
      {rows.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 2, p: 2 }}>
          <Typography align="center">
            {info?.emptyMessage ?? `No data available for ${formattedDimension.toLowerCase()}`}
          </Typography>
        </Paper>
      ) : (
        <RankingTable
          title={`${formattedDimension} sensor usage`}
          showRank={false}
          nameLabel="Type"
          countLabel="Installations"
          shareLabel="Share of sample"
          secondaryCountLabel={countLabel}
          emphasis={
            metric === "count" ? "secondaryCount" : metric === "percentage" ? "share" : "count"
          }
          rows={rows.map((item) => ({
            id: item.key_name,
            name: (
              <Stack sx={{ gap: 0.5 }}>
                {sensorCategoryLabel(item.key_name, dimension)}
                <DistributionBar value={item[metric]} max={max} />
              </Stack>
            ),
            count: numberFormat.format(item.installation_count),
            share: `${item.percentage.toFixed(2)}%`,
            secondaryCount: numberFormat.format(item.count),
          }))}
        />
      )}
    </>
  );
};
