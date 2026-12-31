import Typography from "@mui/material/Typography";

import type { MetricKey } from "./sensorMetric";

export const SensorMetricContext = ({
  metric,
  countDescription = "Each Powercalc sensor counts separately, even if several belong to one installation.",
}: {
  metric: MetricKey;
  countDescription?: string;
}) => (
  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
    {metric === "percentage"
      ? "Bars show the share of installations (0–100%)."
      : "The largest count in each list fills the bar."}{" "}
    {metric === "count"
      ? countDescription
      : "Each installation counts once per category. Categories can overlap, so shares can add up to more than 100%."}
  </Typography>
);
