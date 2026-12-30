import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import Grid from "@mui/material/Grid";

import { MetricCard } from "../../shared/MetricCard";

export const ContributorMetrics = ({
  recentProfileCount,
  recentContributorCount,
  onShowActiveContributors,
}: {
  recentProfileCount: number;
  recentContributorCount: number;
  onShowActiveContributors: () => void;
}) => (
  <Grid
    container
    spacing={2}
    sx={{
      containerType: "inline-size",
      "@container (max-width: 17.5rem)": { "& > *": { width: "100%" } },
    }}
  >
    <Grid size={{ xs: 6 }}>
      <MetricCard
        icon={<TrendingUpOutlinedIcon />}
        value={recentProfileCount}
        label={recentProfileCount === 1 ? "profile added" : "profiles added"}
      />
    </Grid>
    <Grid size={{ xs: 6 }}>
      <MetricCard
        icon={<CalendarMonthOutlinedIcon />}
        value={recentContributorCount}
        label={recentContributorCount === 1 ? "active contributor" : "active contributors"}
        action={
          recentContributorCount > 0
            ? { label: "Show all", onClick: onShowActiveContributors }
            : undefined
        }
      />
    </Grid>
  </Grid>
);
