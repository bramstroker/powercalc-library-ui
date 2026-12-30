import Typography from "@mui/material/Typography";

import type { MetricKey } from "./sensorMetric";

export const SensorMetricContext = ({ metric }: { metric: MetricKey }) => (
  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
    {metric === "count"
      ? "Each Powercalc sensor counts separately, even if several belong to one installation."
      : "Each installation counts once per category. Categories can overlap, so shares of reporting installations can add up to more than 100%."}
  </Typography>
);
