import SensorsIcon from "@mui/icons-material/Sensors";
import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

import type { Summary } from "../../api/analytics.api";
import { HomeAssistantIcon } from "../shared/HomeAssistantIcon";
import { Logo } from "../shared/Logo";
import { MetricCard } from "../shared/MetricCard";

type Props = {
  summary: Summary;
  optInTrend?: ReactNode;
  sensorTrend?: ReactNode;
};

export const InstallationMetrics = ({ summary, optInTrend, sensorTrend }: Props) => {
  const hasMarketplace = Number.isFinite(summary.marketplace_installs);
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2,minmax(0,1fr))",
          md: hasMarketplace ? "repeat(3,minmax(0,1fr))" : undefined,
        },
        gap: { xs: 1.5, sm: 2 },
        mb: { xs: 1.5, sm: 2 },
      }}
    >
      <MetricCard
        icon={<Logo width={24} height={24} />}
        label="Powercalc opt-ins"
        value={summary.sampled_installations}
      >
        {optInTrend}
      </MetricCard>
      <MetricCard icon={<SensorsIcon />} label="Reported sensors" value={summary.total_sensors}>
        {sensorTrend}
      </MetricCard>
      {hasMarketplace && (
        <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}>
          <MetricCard
            horizontal
            icon={<HomeAssistantIcon />}
            label="HA Marketplace installs"
            value={summary.marketplace_installs}
          >
            <Typography
              component="p"
              variant="caption"
              color="text.secondary"
              sx={{ px: { xs: 1.5, sm: 2 }, pb: 1.5, lineHeight: 1.45 }}
            >
              Only Home Assistant analytics opt-ins count here.{" "}
              {summary.marketplace_installs > 0 &&
                "We estimate 3–4× as many Powercalc installs overall."}
            </Typography>
          </MetricCard>
        </Box>
      )}
    </Box>
  );
};
