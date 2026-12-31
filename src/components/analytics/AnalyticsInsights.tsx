import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Box, Paper, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import type { ProfileStats } from "../../api/analytics.api";
import {
  analyticsProfilesQuery,
  missingProfilesQuery,
  sensorDimensionsQuery,
} from "../../queries/analytics.query";
import { numberFormat } from "../../utils/formatters";
import { humanizeIdentifier } from "../../utils/profilePresentation";

import { groupCounts } from "./outcomes/counts";
import { formatAverage, rankProfiles } from "./profileRanks";

const profileLink = ({ manufacturer, model, installation_count }: ProfileStats) =>
  "/analytics/profiles?" +
  new URLSearchParams({ manufacturer, model, ...(installation_count < 100 ? { min: "1" } : {}) });

export const AnalyticsInsights = () => {
  const profiles = useQuery(analyticsProfilesQuery()).data ?? [];
  const missing = useQuery(missingProfilesQuery()).data ?? [];
  const sensors = useQuery(sensorDimensionsQuery()).data ?? [];
  const insights = [];
  const top = rankProfiles(profiles, "installations", 1)[0]?.row;
  if (top)
    insights.push({
      title: "Most used profile",
      value: `${humanizeIdentifier(top.manufacturer)} ${top.model}`,
      detail: `${numberFormat.format(top.installation_count)} installations`,
      to: profileLink(top),
    });
  const requested = missing
    .filter((row) => row.installation_count >= 5)
    .sort((a, b) => b.installation_count - a.installation_count)[0];
  if (requested)
    insights.push({
      title: "Most reported missing model",
      value: `${humanizeIdentifier(requested.manufacturer)} ${requested.model}`,
      detail: `${numberFormat.format(requested.installation_count)} installations`,
      to: "/analytics/profiles?" + new URLSearchParams({ view: "missing", q: requested.model }),
    });
  const states = groupCounts(sensors, ["by_sensor_state"]).by_sensor_state ?? {};
  const total = Object.values(states).reduce((sum, count) => sum + count, 0);
  if (total) {
    const available = states.available ?? 0;
    insights.push({
      title: "Available sensors",
      value: `${((100 * available) / total).toFixed(2)}%`,
      detail: `${numberFormat.format(available)} of ${numberFormat.format(total)} reported sensors`,
      to: "/analytics/sensor-health",
    });
  }
  if (insights.length < 3) {
    const frequent = rankProfiles(profiles, "average", 100)[0];
    if (frequent && frequent.row !== top)
      insights.push({
        title: "Most sensors per installation",
        value: `${humanizeIdentifier(frequent.row.manufacturer)} ${frequent.row.model}`,
        detail: `${formatAverage(frequent.value)} on average · 100+ installations`,
        to: profileLink(frequent.row) + "&rank=average",
      });
  }
  if (!insights.length) return null;
  return (
    <Box
      component="section"
      aria-label="Highlights"
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: `repeat(${insights.length}, minmax(0,1fr))` },
        gap: 2,
        mb: 3,
      }}
    >
      {insights.map(({ title, value, detail, to }) => (
        <Paper
          component={Link}
          to={to}
          key={title}
          variant="outlined"
          sx={{
            display: "block",
            textDecoration: "none",
            borderRadius: 2,
            p: 2,
            overflowWrap: "anywhere",
            "&:hover": { borderColor: "primary.main" },
          }}
        >
          <Typography
            component="h2"
            variant="body2"
            sx={{ fontWeight: 600, display: "flex", justifyContent: "space-between", gap: 1 }}
          >
            {title}
            <ChevronRightIcon color="primary" fontSize="small" />
          </Typography>
          <Typography
            variant="h6"
            component="p"
            sx={{ fontWeight: 700, my: 0.5, color: "primary.main" }}
          >
            {value}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {detail}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
};
