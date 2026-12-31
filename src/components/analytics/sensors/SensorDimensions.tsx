import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { Typography, Box, Paper, Grid, Button, Tooltip } from "@mui/material";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";

import type { SensorStats } from "../../../api/analytics.api";
import {
  getSensorDimension,
  SENSOR_DIMENSIONS,
  sensorDimensionTitle,
} from "../../../config/sensorDimensions.mjs";
import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import { sensorDimensionsQuery } from "../../../queries/analytics.query";
import { numberFormat } from "../../../utils/formatters";
import { AnalyticsHeader } from "../AnalyticsHeader";
import { DistributionBars } from "../DistributionBars";
import { outcomePath } from "../outcomes/counts";

import { MetricsSelect } from "./MetricsSelect";
import { sensorCategoryLabel } from "./sensorCategoryLabel";
import { SensorDimensionDetailView } from "./SensorDimensionDetailView";
import type { MetricKey } from "./sensorMetric";
import { parseMetricKey, rankedSensors } from "./sensorMetric";
import { SensorMetricContext } from "./SensorMetricContext";

const groupByDimension = (data: SensorStats[]): Record<string, SensorStats[]> => {
  const groups: Record<string, SensorStats[]> = Object.create(null);
  const reported = new Set(data.map((item) => item.dimension));
  // Keep reports with a rollout message reachable before the first positive counts.
  for (const [dimension, info] of Object.entries(SENSOR_DIMENSIONS)) {
    if (reported.has(dimension) || "emptyMessage" in info) groups[dimension] = [];
  }
  for (const item of data) {
    if (!outcomePath(item.dimension)) (groups[item.dimension] ??= []).push(item);
  }
  return groups;
};

export const SensorDimensions = () => {
  const navigate = useNavigate();
  const { dimension: urlDimension } = useParams<{ dimension: string }>();
  const { searchParams, updateSearchParams } = useUrlSearchParams();

  const selectedMetric = parseMetricKey(searchParams.get("metric"));

  const { data } = useSuspenseQuery(sensorDimensionsQuery());

  const handleMetricChange = (value: MetricKey) => {
    updateSearchParams({ metric: value });
  };

  const handleShowDetails = (dimension: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("metric", selectedMetric);
    void navigate({
      pathname: `/analytics/sensor-dimensions/${encodeURIComponent(dimension)}`,
      search: next.toString(),
    });
  };

  const handleBackToOverview = () => {
    const next = new URLSearchParams(searchParams);
    next.set("metric", selectedMetric);
    void navigate({ pathname: "/analytics/sensor-dimensions", search: next.toString() });
  };

  const groupedData = useMemo(() => groupByDimension(data), [data]);

  const dimensions = Object.keys(groupedData);

  const dedicatedReport = urlDimension && outcomePath(urlDimension);
  if (dedicatedReport) return <Navigate replace to={dedicatedReport} />;

  // If a dimension is specified in the URL, show the detailed view
  if (urlDimension && groupedData[urlDimension]) {
    return (
      <SensorDimensionDetailView
        dimension={urlDimension}
        data={groupedData[urlDimension]}
        metric={selectedMetric}
        onBack={handleBackToOverview}
        onMetricChange={handleMetricChange}
      />
    );
  }

  // Show the largest categories; details retain the complete distribution.
  return (
    <>
      <AnalyticsHeader
        title="Sensor usage"
        description="Compare the most common categories or open Details for all results."
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Sensor usage" },
        ]}
        filterSection={
          <>
            <Button component={Link} to="/analytics/group-sizes" sx={{ textTransform: "none" }}>
              Group sizes
            </Button>
            <MetricsSelect value={selectedMetric} onChange={handleMetricChange} />
          </>
        }
      />

      <SensorMetricContext metric={selectedMetric} />
      {!Object.values(groupedData).some((rows) => rows.length) && (
        <Typography color="text.secondary">No sensor usage data available.</Typography>
      )}
      <Grid container spacing={2}>
        {dimensions.map((dimension) => {
          const { rows, max } = rankedSensors(groupedData[dimension], selectedMetric);
          const positive = rows.filter((item) => item[selectedMetric] > 0);
          const dimensionInfo = getSensorDimension(dimension);
          const title = sensorDimensionTitle(dimension);
          const unit =
            selectedMetric === "count"
              ? (dimensionInfo?.countLabel?.toLowerCase() ?? "sensors")
              : selectedMetric === "percentage"
                ? "share of installations"
                : "installations";

          return (
            <Grid size={{ xs: 12, md: 6 }} key={dimension}>
              <Paper
                component="section"
                aria-label={title}
                variant="outlined"
                sx={{ borderRadius: 2, p: { xs: 1.5, sm: 2 }, height: "100%" }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1.5,
                    flexWrap: "wrap",
                    gap: 1,
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                      {title}
                    </Typography>
                    {dimensionInfo?.description && (
                      <Tooltip title={dimensionInfo.description} arrow describeChild>
                        <Box
                          component="span"
                          role="img"
                          tabIndex={0}
                          aria-label={`${title}: ${dimensionInfo.description}`}
                          sx={{ display: "inline-flex", ml: 0.5, color: "text.secondary" }}
                        >
                          <InfoOutlinedIcon aria-hidden="true" fontSize="small" />
                        </Box>
                      </Tooltip>
                    )}
                  </Box>
                  <Button
                    size="small"
                    sx={{ textTransform: "none" }}
                    endIcon={<ChevronRightIcon />}
                    onClick={() => handleShowDetails(dimension)}
                  >
                    Details
                  </Button>
                </Box>

                {positive.length === 0 ? (
                  <Typography color="text.secondary">
                    {dimensionInfo?.emptyMessage ?? "No data"}
                  </Typography>
                ) : (
                  <>
                    {dimensionInfo?.sampleNote && selectedMetric !== "count" && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        {dimensionInfo.sampleNote}
                      </Typography>
                    )}
                    {positive.length > 8 && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        Top 8 of {positive.length} categories.
                      </Typography>
                    )}
                    <DistributionBars
                      title={title}
                      unit={unit}
                      max={max}
                      rows={positive.slice(0, 8).map((item) => {
                        const installations = numberFormat.format(item.installation_count);
                        const share = `${item.percentage.toFixed(2)}%`;
                        const values =
                          selectedMetric === "count"
                            ? { primary: `${numberFormat.format(item.count)} ${unit}` }
                            : selectedMetric === "percentage"
                              ? { primary: share, secondary: installations }
                              : { primary: installations, secondary: share };
                        return {
                          id: item.key_name,
                          label: sensorCategoryLabel(item.key_name, dimension),
                          value: item[selectedMetric],
                          ...values,
                        };
                      })}
                    />
                  </>
                )}
              </Paper>
            </Grid>
          );
        })}
      </Grid>
    </>
  );
};
