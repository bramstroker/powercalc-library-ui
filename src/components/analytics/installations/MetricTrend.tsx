import { Box, Link, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { Sparkline } from "../../shared/charts/Sparkline";

type MetricTrendProps = {
  detail: string;
  pending: boolean;
  failed: boolean;
  metric: "optin_date" | "sensors";
  data: { date: string; count: number | null }[];
};

export const MetricTrend = ({ detail, data, metric, pending, failed }: MetricTrendProps) => (
  <Link
    component={RouterLink}
    aria-label={metric === "optin_date" ? "View opt-in trend" : "View sensor trend"}
    to={"/analytics/time-series?metric=" + metric}
    underline="hover"
    sx={{ display: "block", px: { xs: 1.5, sm: 2 }, pb: 1.5 }}
  >
    <Typography
      component="p"
      variant="caption"
      sx={{ color: "text.secondary", lineHeight: 1.4, minHeight: { xs: "2.8em", sm: "auto" } }}
    >
      {pending ? "Loading trend…" : failed ? "Trend unavailable" : detail}
    </Typography>
    {data.some((point) => point.count !== null) && (
      <Box sx={{ color: metric === "optin_date" ? "primary.main" : "success.main", mt: 0.5 }}>
        <Sparkline
          id={"trend-" + metric}
          values={data.map((p) => p.count)}
          dates={data.map((p) => p.date)}
        />
      </Box>
    )}
  </Link>
);
