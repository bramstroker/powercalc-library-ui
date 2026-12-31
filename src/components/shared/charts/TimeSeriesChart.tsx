import { Box, Card, CardContent } from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { LineChart } from "@mui/x-charts/LineChart";
import * as React from "react";

import { visuallyHiddenSx } from "../../../utils/accessibility";

export enum Grouping {
  Day = "day",
  Week = "week",
  Month = "month",
}

export type ChartType = "line" | "bar";

type Props = {
  series: Point[];
  label: string;
  chartType?: ChartType;
  grouping?: Grouping;
  height?: number;
  hideLegend?: boolean;
};

type Point = { date: string; count: number | null };

const getISOWeekYear = (date: Date): { week: number; year: number } => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

  // Set to nearest Thursday: current date + 4 - current day number
  // (Sunday = 0 → 7)
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);

  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  return {
    week,
    year: d.getUTCFullYear(),
  };
};

export const TimeSeriesChart = ({
  series,
  label,
  chartType = "line",
  grouping = Grouping.Day,
  height = 300,
  hideLegend = false,
}: Props) => {
  const x = React.useMemo(() => series.map((p) => new Date(p.date)), [series]);
  const y = React.useMemo(() => series.map((p) => p.count), [series]);
  const min = y.reduce<number>((low, n) => Math.min(low, n ?? 0), 0);
  const max = y.reduce<number>((high, n) => Math.max(high, n ?? 0), 0);
  const zero = min < 0 && (
    <ChartsReferenceLine y={0} lineStyle={{ stroke: "currentColor", strokeWidth: 1.5 }} />
  );
  const chartProps = {
    hideLegend,
    height,
    margin: { left: 0, right: 24, top: 14, bottom: 4 },
    grid: { vertical: series.length <= 16, horizontal: true },
    yAxis: [{ width: 64, tickNumber: 5, min, max: max || (min < 0 ? 0 : 1) }],
    skipAnimation: true,
  };

  const xLabelFormatter = (d: Date) => {
    if (grouping === Grouping.Week) {
      const { week, year } = getISOWeekYear(d);
      return `W${week} ${year}`;
    }
    if (grouping === Grouping.Month) {
      return d.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", year: "numeric" });
    }
    return d.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "2-digit" });
  };

  const axis = {
    data: x,
    tickLabelMinGap: 18,
    disableTicks: series.length > 30,
    valueFormatter: xLabelFormatter,
  };

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent sx={{ p: { xs: 1, sm: 2 }, "&:last-child": { pb: { xs: 1, sm: 2 } } }}>
        {chartType === "line" ? (
          <LineChart
            {...chartProps}
            xAxis={[{ ...axis, scaleType: "point" }]}
            series={[
              {
                data: y,
                label,
                curve: "linear",
                showMark: ({ index }) => y[index - 1] == null && y[index + 1] == null,
              },
            ]}
          >
            {zero}
          </LineChart>
        ) : (
          <BarChart
            {...chartProps}
            xAxis={[{ ...axis, scaleType: "band" }]}
            series={[{ data: y, label }]}
          >
            {zero}
          </BarChart>
        )}
        <Box component="table" sx={visuallyHiddenSx}>
          <caption>{label} over time</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>{label}</th>
            </tr>
          </thead>
          <tbody>
            {series.map((point) => (
              <tr key={point.date}>
                <th scope="row">{point.date}</th>
                <td>{point.count ?? "No data"}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </CardContent>
    </Card>
  );
};
