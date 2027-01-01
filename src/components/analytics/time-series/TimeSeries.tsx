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

import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import { analyticsTimeSeriesQuery } from "../../../queries/analytics.query";
import type { analyticsDates } from "../../../queries/analyticsDates";
import { numberFormat } from "../../../utils/formatters";
import {
  type ChartType,
  Grouping,
  TimeSeriesChart,
  usageLabel,
} from "../../shared/charts/TimeSeriesChart";
import { ReportError } from "../../shared/ReportError";
import { ReportPanel } from "../../shared/ReportPanel";
import { AnalyticsHeader } from "../AnalyticsHeader";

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
  const trend = React.useMemo(
    () => groupTrend(data ?? [], start, end, grouping),
    [data, start, end, grouping],
  );
  const event =
    new Date(metric.event.date) >= start && new Date(metric.event.date) <= end
      ? metric.event
      : undefined;
  return (
    <ReportPanel
      title={metric.label}
      sx={{ my: 2 }}
      actions={
        data && trend.reported > 0 ? (
          <Typography variant="body2" color="text.secondary">
            {numberFormat.format(trend.total)} total · {trend.reported} of {trend.days} days
            reported
          </Typography>
        ) : null
      }
    >
      {!data ? (
        isError ? (
          <ReportError report={metric.label.toLowerCase()} retry={() => void refetch()} />
        ) : (
          <Typography role="status">Loading chart…</Typography>
        )
      ) : trend.reported ? (
        <TimeSeriesChart
          title={metric.label}
          axis={trend.series.map((point) => point.date)}
          formatTick={(date) => usageLabel(date, grouping)}
          lines={[{ data: trend.series.map((point) => point.count), label: metric.label }]}
          bars={chartType === "bar"}
          height={compact ? 200 : 320}
          marker={grouping === Grouping.Day ? event?.date : undefined}
        />
      ) : (
        <Typography color="text.secondary">
          No data for this period. Try a different date range.
        </Typography>
      )}
      {event && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {event.date} · {event.text}
        </Typography>
      )}
    </ReportPanel>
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
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const selectedMetric =
    trendMetrics.find((m) => m.value === searchParams.get("metric"))?.value ?? "all";
  const [chartType, setChartType] = useState<ChartType>("line");

  const [startDate = dates.start, setStartDate] = useState<Date>();
  const [endDate = dates.toUTC, setEndDate] = useState<Date>();

  const handleGroupingChange = (event: SelectChangeEvent) => {
    setSelectedGrouping(event.target.value as Grouping);
  };

  const handleMetricChange = (event: SelectChangeEvent) => {
    updateSearchParams({ metric: event.target.value === "all" ? null : event.target.value });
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
        breadcrumb="Usage over time"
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
