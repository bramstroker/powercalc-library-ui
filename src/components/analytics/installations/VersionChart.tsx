import { Typography } from "@mui/material";

import type { VersionInfo } from "../../../api/analytics.api";

import { InstallationDistribution } from "./InstallationDistribution";

interface VersionChartProps {
  title: string;
  data: VersionInfo[];
}

export const VersionChart = ({ title, data }: VersionChartProps) => (
  <InstallationDistribution
    title={title}
    limit={10}
    rows={data.map(({ version, installation_count, percentage }) => ({
      id: version,
      label: version,
      count: installation_count,
      percentage,
    }))}
    empty={<Typography color="text.secondary">No version data available.</Typography>}
  />
);
