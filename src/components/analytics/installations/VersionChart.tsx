import { Typography, Box, Card, CardContent } from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";

import type { VersionInfo } from "../../../api/analytics.api";
import { compactNumberFormat } from "../../../utils/formatters";

interface VersionChartProps {
  title: string;
  data: VersionInfo[];
  color: string;
}

export const VersionChart = ({ title, data, color }: VersionChartProps) => {
  const series = data.map((item) => item.installation_count);
  const labels = data.map((item) => item.version);

  return (
    <Card variant="outlined" sx={{ borderRadius: 2, height: "100%" }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 1 } }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }} gutterBottom>
          {title}
        </Typography>
        {data.length ? (
          <Box sx={{ height: data.length * 34 + 88 }}>
            <BarChart
              layout="horizontal"
              hideLegend={true}
              margin={{ right: 24, top: 8, bottom: 12 }}
              xAxis={[
                {
                  label: "Installations",
                  valueFormatter: (value: number) => compactNumberFormat.format(value),
                },
              ]}
              series={[
                {
                  data: series,
                  label: "Installations",
                  color: color,
                },
              ]}
              yAxis={[
                {
                  scaleType: "band",
                  data: labels,
                  width: 80,
                },
              ]}
            />
          </Box>
        ) : (
          <Typography color="text.secondary">No version data available.</Typography>
        )}
      </CardContent>
    </Card>
  );
};
