import FactoryOutlinedIcon from "@mui/icons-material/FactoryOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import LibraryBooksOutlinedIcon from "@mui/icons-material/LibraryBooksOutlined";
import StarOutlineIcon from "@mui/icons-material/StarOutlineOutlined";
import { Box, Paper, Skeleton, Stack, Typography } from "@mui/material";
import { useQueries, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import type { LibraryJson } from "../../api/library.api";
import { dailySummaryQuery } from "../../queries/analytics.query";
import { browseLibraryQuery } from "../../queries/library.query";
import { numberFormat } from "../../utils/formatters";
import { Sparkline } from "../shared/charts/Sparkline";

import { githubHandle } from "./history/contributions";
import { recentRange, seriesValues } from "./history/history";
import { overviewKeys, overviewQueries } from "./history/overviewQueries";

const tiles = {
  library_profiles: {
    label: "Profiles",
    Icon: LibraryBooksOutlinedIcon,
    to: "/statistics/growth",
    color: "primary.main",
  },
  library_manufacturers: {
    label: "Manufacturers",
    Icon: FactoryOutlinedIcon,
    to: "/statistics/coverage",
    color: "info.main",
  },
  library_authors: {
    label: "Contributors",
    Icon: GroupOutlinedIcon,
    to: "/statistics/contributions",
    color: "success.main",
  },
  github_stars: {
    label: "GitHub stars",
    Icon: StarOutlineIcon,
    to: "/statistics/activity",
    color: "warning.main",
  },
} as const;

const libraryTotals = ({ manufacturers }: LibraryJson) => {
  const models = manufacturers.flatMap((brand) => brand.models);
  const authors = new Set(
    models.flatMap(
      (profile) =>
        profile.authors?.map((a) => githubHandle(a.github).toLowerCase()).filter(Boolean) ?? [],
    ),
  );
  return {
    library_profiles: models.length,
    library_manufacturers: manufacturers.length,
    library_authors: authors.size,
  };
};

export const ProjectMetrics = ({ today }: { today: Date }) => {
  const { data: library } = useSuspenseQuery({ ...browseLibraryQuery(), select: libraryTotals });
  const { data: summary } = useQuery({ ...dailySummaryQuery(), retry: false });
  const queries = useQueries({ queries: overviewQueries(today) });
  const period = recentRange(today, "day", 90);
  const counts = { ...library, github_stars: summary?.github_stars };
  return (
    <Box
      component="section"
      aria-label="Project totals"
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" },
        gap: { xs: 1.5, sm: 2 },
        mb: { xs: 2, sm: 3 },
      }}
    >
      {overviewKeys.map((key, index) => {
        const { label, Icon, to, color } = tiles[key];
        const query = queries[index];
        const { values, change, reported } = seriesValues(query.data ?? [], period, "last");
        const total = counts[key];
        const delta =
          change === null ? null : (change > 0 ? "+" : "") + numberFormat.format(change);
        return (
          <Paper
            variant="outlined"
            component={Link}
            to={to}
            key={key}
            sx={{
              p: { xs: 1.5, sm: 2 },
              pb: { xs: 1, sm: 1.25 },
              borderRadius: 2,
              display: "flex",
              flexDirection: "column",
              textDecoration: "none",
              color: "text.primary",
              "&:hover": { borderColor: color, bgcolor: "action.hover" },
              "&:focus-visible": { outline: "2px solid", outlineColor: color, outlineOffset: 2 },
            }}
          >
            <Stack direction="row" sx={{ gap: 0.75, alignItems: "center", mb: 0.75 }}>
              <Icon sx={{ fontSize: { xs: 16, sm: 20 }, color }} />
              <Typography
                variant="body2"
                sx={{ fontSize: { xs: 12, sm: 14 }, fontWeight: 600, color: "text.secondary" }}
              >
                {label}
              </Typography>
            </Stack>
            <Stack
              direction="row"
              sx={{
                gap: 0.75,
                alignItems: "center",
                flexWrap: "wrap",
                justifyContent: "space-between",
                mb: 1,
              }}
            >
              <Typography
                component="span"
                sx={{
                  fontSize: { xs: 23, sm: 30 },
                  fontWeight: 750,
                  letterSpacing: "-.025em",
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1.2,
                }}
              >
                {total == null ? "—" : numberFormat.format(total)}
              </Typography>
              {delta !== null && (
                <Typography
                  variant="caption"
                  component="span"
                  sx={{
                    fontWeight: 650,
                    px: 0.75,
                    py: 0.125,
                    borderRadius: 1,
                    bgcolor: "action.hover",
                    color: (change ?? 0) > 0 ? "success.main" : "text.secondary",
                  }}
                >
                  {delta}
                </Typography>
              )}
            </Stack>
            <Box sx={{ color, mt: "auto", height: 44 }}>
              {query.isPending ? (
                <Skeleton variant="rounded" height={40} />
              ) : reported ? (
                <Sparkline dates={period.dates} id={"trend-" + key} values={values} />
              ) : (
                <Typography variant="caption" color="text.secondary">
                  Trend unavailable
                </Typography>
              )}
            </Box>
          </Paper>
        );
      })}
    </Box>
  );
};
