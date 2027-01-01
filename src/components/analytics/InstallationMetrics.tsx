import SensorsIcon from "@mui/icons-material/Sensors";
import { Box, Link, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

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
        containerType: "inline-size",
        "@container (max-width: 17.5rem)": { "& > *": { gridColumn: "1 / -1" } },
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
              This count only includes Powercalc installs reported to{" "}
              <Link
                href="https://analytics.home-assistant.io/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Home Assistant Analytics
              </Link>
              . Home Assistant estimates that fewer than 1 in 4 of its users opt in.{" "}
              <Link component={RouterLink} to="/statistics/growth">
                Project growth
              </Link>
            </Typography>
          </MetricCard>
        </Box>
      )}
    </Box>
  );
};
