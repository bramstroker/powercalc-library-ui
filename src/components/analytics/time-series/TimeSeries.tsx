import BarChartIcon from "@mui/icons-material/BarChart";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import type { SelectChangeEvent } from "@mui/material";
import {
  Box,
  Button,
  ButtonGroup,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";

import { analyticsTimeSeriesQuery } from "../../../queries/analytics.query";
import type { analyticsDates } from "../../../queries/analyticsDates";
import { numberFormat } from "../../../utils/formatters";
import type { ChartType } from "../../shared/charts/TimeSeriesChart";
import { Grouping, TimeSeriesChart } from "../../shared/charts/TimeSeriesChart";
import { AnalyticsHeader } from "../AnalyticsHeader";
import { ReportError } from "../ReportError";

import { firstTrendDate, groupTrend, trendMetrics } from "./trends";

const TrendPanel = ({
  metric,
  start,
  end,
  grouping,
  chartType,
  compact,
}: {
  metric: (typeof trendMetrics)[number];
  start: Date;
  end: Date;
  grouping: Grouping;
  chartType: ChartType;
  compact: boolean;
}) => {
  const { data, isError, refetch } = useQuery(
    analyticsTimeSeriesQuery(metric.value, "day", "UTC", start, end),
  );
  const trend = React.useMemo(() => {
    const points = data?.series.find((s) => s.name === metric.value)?.points;
    return groupTrend(points ?? [], start, end, grouping);
  }, [data, metric, start, end, grouping]);
  return (
    <Box component="section" aria-label={metric.label} sx={{ mt: 2, mb: 2 }}>
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "baseline", mb: 0.5 }}>
        <Typography component="h2" variant="h6" sx={{ mr: "auto" }}>
          {metric.label}
        </Typography>
        {data && trend.reported > 0 && (
          <Typography variant="body2" color="text.secondary">
            {numberFormat.format(trend.total)} total · {trend.reported} of {trend.days} days
            reported
          </Typography>
        )}
      </Box>
      {!data ? (
        isError ? (
          <ReportError report={metric.label.toLowerCase()} retry={() => void refetch()} />
        ) : (
          <Typography role="status">Loading chart…</Typography>
        )
      ) : trend.reported ? (
        <TimeSeriesChart
          series={trend.series}
          label={metric.label}
          chartType={chartType}
          grouping={grouping}
          height={compact ? 200 : 320}
          hideLegend
        />
      ) : (
        <Typography color="text.secondary">
          No data for this period. Try a different date range.
        </Typography>
      )}
    </Box>
  );
};

const dateFieldSx = {
  "& input": {
    px: { xs: 0.75, sm: 1.75 },
    fontSize: { xs: "0.875rem", sm: "1rem" },
    height: "23px",
  },
};

export const TimeSeries = ({ dates }: { dates: ReturnType<typeof analyticsDates> }) => {
  const [selectedGrouping, setSelectedGrouping] = useState<Grouping>(Grouping.Day);
  const [selectedMetric, setSelectedMetric] = useState("all");
  const [chartType, setChartType] = useState<ChartType>("line");

  const [startDate = dates.start, setStartDate] = useState<Date>();
  const [endDate = dates.toUTC, setEndDate] = useState<Date>();

  const handleGroupingChange = (event: SelectChangeEvent) => {
    setSelectedGrouping(event.target.value as Grouping);
  };

  const handleMetricChange = (event: SelectChangeEvent) => {
    setSelectedMetric(event.target.value);
  };

  const handleStartDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.value) return;
    const next = new Date(`${event.target.value}T00:00:00Z`);
    if (!Number.isNaN(next.valueOf()) && next >= new Date(firstTrendDate) && next <= endDate)
      setStartDate(next);
  };

  const handleEndDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.value) return;
    const next = new Date(`${event.target.value}T00:00:00Z`);
    if (!Number.isNaN(next.valueOf()) && next >= startDate && next <= dates.toUTC) setEndDate(next);
  };

  const groupingOptions = [
    { value: Grouping.Day, label: "Day" },
    { value: Grouping.Week, label: "Week" },
    { value: Grouping.Month, label: "Month" },
  ];

  const filterControls = (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2,minmax(0,1fr))",
          md: "minmax(205px, 1.5fr) minmax(114px, 1fr) auto repeat(2, minmax(154px, 1fr))",
        },
        gap: 1.5,
        alignItems: "stretch",
      }}
    >
      <FormControl size="small" sx={{ minWidth: 0, gridColumn: { xs: "1 / -1", md: "auto" } }}>
        <InputLabel id="metric-select-label">Metric</InputLabel>
        <Select
          labelId="metric-select-label"
          value={selectedMetric}
          label="Metric"
          onChange={handleMetricChange}
        >
          <MenuItem value="all">All metrics</MenuItem>
          {trendMetrics.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 0 }}>
        <InputLabel id="grouping-select-label">Grouping</InputLabel>
        <Select
          labelId="grouping-select-label"
          value={selectedGrouping}
          label="Grouping"
          onChange={handleGroupingChange}
        >
          {groupingOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <ButtonGroup
        variant="outlined"
        aria-label="Chart type selection"
        sx={{ minHeight: 40, "& .MuiButton-root": { flex: 1 } }}
      >
        <Button
          aria-pressed={chartType === "line"}
          onClick={() => setChartType("line")}
          variant={chartType === "line" ? "contained" : "outlined"}
          aria-label="Line chart"
        >
          <ShowChartIcon />
        </Button>
        <Button
          aria-pressed={chartType === "bar"}
          onClick={() => setChartType("bar")}
          variant={chartType === "bar" ? "contained" : "outlined"}
          aria-label="Bar chart"
        >
          <BarChartIcon />
        </Button>
      </ButtonGroup>

      <TextField
        size="small"
        label="From"
        type="date"
        sx={dateFieldSx}
        value={startDate.toISOString().split("T")[0]}
        onChange={handleStartDateChange}
        slotProps={{
          htmlInput: { min: firstTrendDate, max: endDate.toISOString().split("T")[0] },
          inputLabel: { shrink: true },
        }}
      />

      <TextField
        size="small"
        label="To"
        type="date"
        sx={dateFieldSx}
        value={endDate.toISOString().split("T")[0]}
        onChange={handleEndDateChange}
        slotProps={{
          htmlInput: {
            max: dates.toUTC.toISOString().slice(0, 10),
            min: startDate.toISOString().split("T")[0],
          },
          inputLabel: { shrink: true },
        }}
      />
    </Box>
  );

  const selected = trendMetrics.find((option) => option.value === selectedMetric);
  return (
    <>
      <AnalyticsHeader
        title={selected ? `${selected.label} over time` : "Usage over time"}
        description={
          selected?.description ??
          "Compare installation dates, first reports and net changes in reported sensors across the same complete UTC days."
        }
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Usage over time" },
        ]}
      />
      {filterControls}

      {(selected ? [selected] : trendMetrics).map((metric) => (
        <TrendPanel
          key={metric.value}
          metric={metric}
          start={startDate}
          end={endDate}
          grouping={selectedGrouping}
          chartType={chartType}
          compact={!selected}
        />
      ))}
      <Typography variant="body2" color="text.secondary">
        Gaps indicate periods without data. Totals include only reported days in the selected range.
        Recent figures may change as installations qualify after reporting on two separate days.
      </Typography>
    </>
  );
};
