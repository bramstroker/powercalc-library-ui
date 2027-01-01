import { Box, useColorScheme } from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { LineChart } from "@mui/x-charts/LineChart";

import { numberFormat } from "../../../utils/formatters";

export enum Grouping {
  Day = "day",
  Week = "week",
  Month = "month",
}

export type ChartType = "line" | "bar";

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

const monthName = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const dayName = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
export const periodLabel = (s: string, bucket: "day" | "week" | "month") =>
  (bucket === "month" ? monthName : dayName).format(new Date(s));

export const usageLabel = (key: string, grouping: Grouping) => {
  if (grouping === Grouping.Week) {
    const { week, year } = getISOWeekYear(new Date(key));
    return "W" + week + " " + year;
  }
  return periodLabel(key, grouping);
};
type Line = { label: string; data: (number | null)[] };
export const percent = (n: number | null) => (n === null ? "—" : n.toFixed(1) + "%");

export const TimeSeriesChart = ({
  title,
  axis,
  height = 230,
  formatTick,
  lines,
  bars = false,
  percentages = false,
  labels = axis,
  marker,
  onSelect,
  selectedIndex,
}: {
  title: string;
  axis: string[];
  height?: number;
  formatTick?: (value: string) => string;
  lines: Line[];
  bars?: boolean;
  percentages?: boolean;
  labels?: string[];
  marker?: string;
  onSelect?: (index: number) => void;
  selectedIndex?: number;
}) => {
  const { mode, systemMode } = useColorScheme();
  const dark = (mode === "system" ? systemMode : mode) === "dark";
  const colors = dark ? ["#9daaff", "#61d5b9"] : ["#3f51b5", "#007866"];
  const format = (n: number | null) =>
    n === null ? "No data" : percentages ? percent(n) : numberFormat.format(n);
  const min = lines.reduce(
    (lowest, line) => line.data.reduce<number>((low, v) => Math.min(low, v ?? 0), lowest),
    0,
  );
  const referenceLines = (
    <>
      {min < 0 && (
        <ChartsReferenceLine y={0} lineStyle={{ stroke: "currentColor", strokeWidth: 1.5 }} />
      )}
      {marker && (
        <ChartsReferenceLine
          x={marker}
          lineStyle={{ stroke: "currentColor", strokeDasharray: "4 3", strokeWidth: 1.75 }}
        />
      )}
    </>
  );
  const props = {
    height,
    skipAnimation: true,
    hideLegend: lines.length === 1,
    colors,
    grid: { horizontal: true },
    margin: { top: 10, left: 0, right: 28, bottom: 0 },
    yAxis: [
      {
        min,
        tickMinStep: percentages ? undefined : 1,
        max: percentages
          ? 100
          : lines.every((line) => line.data.every((v) => (v ?? 0) <= 0))
            ? min < 0
              ? 0
              : 1
            : undefined,
        width: 59,
        tickNumber: 5,
        valueFormatter: (n: number) => (percentages ? n + "%" : numberFormat.format(n)),
      },
    ],
  };
  const x = { data: axis, valueFormatter: formatTick, tickLabelMinGap: 14, disableTicks: true };
  const series = lines.map((line) => ({ ...line, valueFormatter: format }));
  return (
    <>
      {bars ? (
        <BarChart
          {...props}
          xAxis={[
            {
              ...x,
              scaleType: "band",
              colorMap: onSelect
                ? {
                    type: "ordinal",
                    values: axis,
                    colors: axis.map((_, i) => colors[i === selectedIndex ? 1 : 0]),
                  }
                : undefined,
            },
          ]}
          series={series}
          onItemClick={onSelect ? (_, item) => onSelect(item.dataIndex) : undefined}
          sx={onSelect ? { "& .MuiBarChart-element": { cursor: "pointer" } } : undefined}
        >
          {referenceLines}
        </BarChart>
      ) : (
        <LineChart
          {...props}
          xAxis={[{ ...x, scaleType: "point" }]}
          series={series.map((line) => ({
            ...line,
            curve: "linear",
            showMark: ({ index }) => line.data[index - 1] == null && line.data[index + 1] == null,
          }))}
        >
          {referenceLines}
        </LineChart>
      )}
      <Box
        component="details"
        sx={{
          mt: 1,
          fontSize: "0.875rem",
          "& summary": { cursor: "pointer", color: "primary.main", fontWeight: 600, py: 0.5 },
          "& table": {
            width: "100%",
            borderCollapse: "collapse",
            fontVariantNumeric: "tabular-nums",
          },
          "& td, & th": { py: 0.75, textAlign: "right", borderBottom: 1, borderColor: "divider" },
          "& th:first-of-type": { textAlign: "left" },
        }}
      >
        <summary aria-label={"View data for " + title}>View data</summary>
        <Box tabIndex={0} sx={{ maxHeight: 280, overflow: "auto" }}>
          <table aria-label={title}>
            <thead>
              <tr>
                <th scope="col">{percentages ? "Day" : "Period"}</th>
                {lines.map((l) => (
                  <th key={l.label} scope="col">
                    {l.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((t, i) => (
                <tr key={t}>
                  <th scope="row">{t}</th>
                  {lines.map((l) => (
                    <td key={l.label}>{format(l.data[i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Box>
      </Box>
    </>
  );
};
