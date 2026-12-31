import {
  Alert,
  Box,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { GroupSize } from "../../../api/analytics.api";
import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import { groupSizesQuery } from "../../../queries/analytics.query";
import { compactNumberFormat, numberFormat } from "../../../utils/formatters";
import { RankingTable } from "../../shared/RankingTable";
import { AnalyticsHeader } from "../AnalyticsHeader";
import { ReportError } from "../ReportError";

import { binWidths, groupDistribution, parseBinWidth } from "./distribution";

const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2 });

const Histogram = ({ data }: { data: GroupSize[] }) => {
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const width = parseBinWidth(searchParams.get("width"));
  const [exact, setExact] = useState(false);
  const distribution = groupDistribution(data, width);
  if (!distribution) return <Typography>No group sizes have been reported yet.</Typography>;
  const { total, median, mean, p90, bins, sizes } = distribution;
  const table = exact
    ? sizes.map(({ group_size, count }) => ({ label: String(group_size), count }))
    : bins;
  return (
    <>
      <Paper variant="outlined" sx={{ borderRadius: 2, mb: 2, p: { xs: 1.5, sm: 2.5 } }}>
        <Box
          component="dl"
          sx={{
            m: 0,
            mb: 3,
            display: "grid",
            gap: 2,
            gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" },
          }}
        >
          {[
            { label: "Reported groups", value: total },
            { label: "Median size", value: median },
            { label: "Average size", value: Math.round(mean * 10) / 10 },
            { label: "90th percentile", value: p90 },
          ].map(({ label, value }) => (
            <Box key={label}>
              <Typography component="dt" variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography
                component="dd"
                variant="h5"
                sx={{ m: 0, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
              >
                {numberFormat.format(value)}
              </Typography>
            </Box>
          ))}
        </Box>
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between", gap: 1.5, flexWrap: "wrap" }}
        >
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
            Groups by size
          </Typography>
          <TextField
            select
            size="small"
            label="Bin width"
            sx={{ minWidth: 144 }}
            value={width}
            onChange={(event) =>
              updateSearchParams({
                width: Number(event.target.value) === 1 ? null : event.target.value,
              })
            }
          >
            {binWidths.map((n) => (
              <MenuItem key={n} value={n}>
                {n === 1 ? "1 sensor" : `${n} sensors`}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        <BarChart
          height={320}
          hideLegend
          grid={{ horizontal: true }}
          margin={{ top: 18, left: 0, right: 10, bottom: 0 }}
          xAxis={[
            {
              scaleType: "band",
              data: bins.map((bin) => bin.label),
              label: "Sensors per group",
              categoryGapRatio: 0.08,
              height: 76,
              tickLabelStyle: { angle: -45, textAnchor: "end", fontSize: 12 },
              tickLabelInterval: () => true,
            },
          ]}
          yAxis={[
            {
              min: 0,
              tickMinStep: 1,
              width: 54,
              valueFormatter: (n: number) => compactNumberFormat.format(n),
            },
          ]}
          series={[
            {
              data: bins.map((bin) => bin.count),
              label: "Groups",
              color: "#1976d2",
              valueFormatter: (value) =>
                value == null
                  ? ""
                  : `${numberFormat.format(value)} (${percent.format(value / total)})`,
            },
          ]}
        />
        <Typography variant="body2" color="text.secondary">
          At least 90% of reported groups contain {numberFormat.format(p90)}{" "}
          {p90 === 1 ? "sensor" : "sensors"} or fewer.
          {bins.length === 11 &&
            ` The final bar includes all groups with more than ${10 * width} sensors.`}
        </Typography>
      </Paper>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", mb: 1 }}
      >
        <Typography variant="h6" component="h2">
          Distribution
        </Typography>
        <FormControlLabel
          control={<Switch checked={exact} onChange={(event) => setExact(event.target.checked)} />}
          label="Show exact sizes"
        />
      </Stack>
      <RankingTable
        title="Group size distribution"
        nameLabel="Sensors per group"
        countLabel="Groups"
        showRank={false}
        shareLabel="Share of groups"
        rows={table.map(({ label, count }) => ({
          id: label,
          name: label,
          count: numberFormat.format(count),
          share: percent.format(count / total),
        }))}
      />
    </>
  );
};

const GroupSizeData = () => {
  const { data, isError, refetch } = useQuery(groupSizesQuery());
  if (data) return <Histogram data={data} />;
  if (isError) return <ReportError report="group sizes" retry={() => void refetch()} />;
  return <Typography role="status">Loading group sizes…</Typography>;
};

export const GroupSizes = () => {
  const { searchParams } = useUrlSearchParams();
  return (
    <>
      <AnalyticsHeader
        title="Group sizes"
        description="Group size counts power and energy sensors separately. One device can contribute both. Each reported group counts once."
        showSampleSize={false}
        breadcrumbItems={[
          { label: "Home", to: "/" },
          { label: "Analytics", to: "/analytics" },
          { label: "Sensor usage", to: "/analytics/sensor-dimensions" },
          { label: "Group sizes" },
        ]}
      />
      {import.meta.env.DEV && searchParams.get("example") === "1" ? (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            Preview with sample data. These figures are fictional.
          </Alert>
          <Histogram
            data={[
              312, 1250, 723, 980, 575, 641, 320, 458, 258, 263, 112, 159, 85, 96, 55, 80, 40, 47,
              38, 28, 12, 24, 10, 18, 8, 7, 5, 2, 1, 1, 2,
            ].map((count, index) => ({ group_size: index + 1, count }))}
          />
        </>
      ) : (
        <GroupSizeData />
      )}
    </>
  );
};
