import type { SvgIconComponent } from "@mui/icons-material";
import { Avatar, Box } from "@mui/material";

import { MetricCard } from "../MetricCard";

import { DirectoryCard } from "./DirectoryCard";

type Report = {
  title: string;
  description: string;
  path: string;
  icon: SvgIconComponent;
};

type Metric = { value: number; label: string; icon: SvgIconComponent };

export const ReportDirectory = ({
  metrics,
  reports,
}: {
  metrics?: [Metric, Metric];
  reports: Report[];
}) => (
  <Box
    sx={{
      display: "grid",
      containerType: "inline-size",
      "@container (max-width: 17.5rem)": { "& > *": { gridColumn: "1 / -1" } },
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: { xs: 1.5, sm: 2 },
    }}
  >
    {metrics?.map(({ label, value, icon: Icon }) => (
      <MetricCard key={label} value={value} label={label} icon={<Icon />} />
    ))}
    {reports.map(({ title, description, path, icon: Icon }, index) => (
      <Box
        key={path}
        sx={{
          gridColumn: {
            xs: "1 / -1",
            md: index === reports.length - 1 && index % 2 === 0 ? "1 / -1" : "auto",
          },
        }}
      >
        <DirectoryCard
          to={path}
          title={title}
          subtitle={description}
          icon={
            <Avatar
              variant="rounded"
              sx={{ width: 44, height: 44, bgcolor: "action.hover", color: "primary.main" }}
            >
              <Icon />
            </Avatar>
          }
        />
      </Box>
    ))}
  </Box>
);
