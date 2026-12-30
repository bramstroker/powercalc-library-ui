import { Box, Typography, useTheme } from "@mui/material";
import { SparkLineChart } from "@mui/x-charts/SparkLineChart";
import type { ReactNode } from "react";

import { MetricCard } from "../../shared/MetricCard";

type StatCardProps = {
  icon: ReactNode;
  label: string;
  value: number;
  detail: string;
  data: { label: string; value: number }[];
};

export const StatCard = ({ icon, label, value, detail, data }: StatCardProps) => {
  const theme = useTheme();
  return (
    <MetricCard icon={icon} label={label} value={value}>
      <Box sx={{ px: { xs: 1.5, sm: 2 }, pb: 1.5 }}>
        <Typography
          component="p"
          variant="caption"
          sx={{ color: "text.secondary", lineHeight: 1.4, minHeight: { xs: "2.8em", sm: "auto" } }}
        >
          {detail}
        </Typography>
        {data.length > 0 && (
          <SparkLineChart
            height={48}
            color={theme.palette.success.main}
            data={data.map((item) => item.value)}
            showHighlight
            showTooltip
            xAxis={{ scaleType: "band", data: data.map((item) => item.label) }}
          />
        )}
      </Box>
    </MetricCard>
  );
};
