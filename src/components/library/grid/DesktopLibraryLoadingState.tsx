import { Box, Skeleton, Stack, Typography } from "@mui/material";
import { Link, useLocation } from "react-router";

import { useLibraryPagination } from "../../../hooks/useLibraryPagination";
import type { PowerProfile } from "../../../types/PowerProfile";
import { connectivityLabel, humanizeIdentifier } from "../../../utils/profilePresentation";
import { profilePath } from "../../../utils/urlSlugs.mjs";
import { FILTER_PANEL_WIDTH } from "../filters/filterPanelLayout";

import { ALIASES_MIN_WIDTH, DEVICE_TYPE_MIN_WIDTH } from "./gridLayout";
import { profileRowId } from "./profileRowId";

const filterSections = [
  { title: "Device type", rows: 5 },
  { title: "Color modes", rows: 3 },
] as const;

/**
 * Viewport-independent HTML cannot know whether it is being prerendered for a phone or a desktop.
 * CSS can. This lightweight panel reserves the desktop filter column from the very first paint;
 * hydration swaps it for the interactive panel without moving the results sideways.
 */
export const DesktopFilterPanelSkeleton = () => (
  <Box
    aria-hidden="true"
    data-testid="desktop-filter-loading"
    sx={(theme) => ({
      display: { xs: "none", md: "block" },
      width: FILTER_PANEL_WIDTH,
      flexShrink: 0,
      overflow: "hidden",
      borderRight: 1,
      borderColor: "divider",
      px: 2,
      pb: 1,
      backgroundColor: theme.palette.grey[100],
      ...theme.applyStyles("dark", { backgroundColor: theme.palette.grey[900] }),
    })}
  >
    <Stack
      direction="row"
      sx={{
        height: 53,
        alignItems: "center",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Typography
        component="span"
        variant="h6"
        sx={{ fontSize: "1rem", fontWeight: 700, flexGrow: 1 }}
      >
        Filters
      </Typography>
      <Skeleton variant="circular" width={28} height={28} />
      <Skeleton variant="circular" width={28} height={28} sx={{ ml: 1 }} />
    </Stack>

    {filterSections.map(({ title, rows }) => (
      <Box key={title} sx={{ py: 1, borderBottom: 1, borderColor: "divider" }}>
        <Stack direction="row" sx={{ height: 32, alignItems: "center", gap: 1 }}>
          <Skeleton variant="circular" width={20} height={20} />
          <Typography component="span" variant="subtitle2" sx={{ fontWeight: 700, flexGrow: 1 }}>
            {title}
          </Typography>
          <Skeleton variant="rounded" width={20} height={20} />
        </Stack>
        {Array.from({ length: rows }, (_, index) => (
          <Stack
            // The position is stable, so it is the meaningful identity for placeholder rows.
            key={index}
            direction="row"
            sx={{ height: 38, alignItems: "center", gap: 1 }}
          >
            <Skeleton variant="rounded" width={20} height={20} />
            <Skeleton width={`${62 + ((index * 11) % 25)}%`} />
          </Stack>
        ))}
      </Box>
    ))}
  </Box>
);

/**
 * Render real profiles while the interactive grid downloads. Keep this table free of
 * DataGrid imports so its contents are available on first paint and without JavaScript.
 */
export const DesktopProfilePreview = ({ rows }: { rows: PowerProfile[] }) => {
  const { pathname, search } = useLocation();
  const { page, pageSize } = useLibraryPagination(rows.length);
  const start = page * pageSize;
  const profiles = rows.slice(start, start + Math.min(pageSize, 25));

  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        overflow: "auto",
        typography: "body2",
        containerType: "inline-size",
        // Match the grid's 1 : 1 : 1.5 : 1 flex columns before its JavaScript loads.
        // A wider name after hydration would repaint the largest text on the page.
        "& table": {
          "--unit": "calc((100cqw - 250px) / 4.5)",
          width: "100%",
          tableLayout: "fixed",
          borderCollapse: "collapse",
        },
        "& th:nth-of-type(2)": { width: "min(180px, var(--unit))" },
        "& th:nth-of-type(3)": { width: "max(140px, var(--unit))" },
        "& th:nth-of-type(5)": { width: "max(160px, var(--unit))" },
        "@container (width >= 1060px)": {
          "& table": { "--unit": "calc((100cqw - 430px) / 3.5)" },
        },
        [`@container (width < ${ALIASES_MIN_WIDTH}px)`]: {
          "& tr > :nth-of-type(5)": { display: "none" },
          "& table": { "--unit": "calc((100cqw - 250px) / 3.5)" },
        },
        [`@container (width < ${DEVICE_TYPE_MIN_WIDTH}px)`]: {
          "& tr > :first-of-type": { display: "none" },
          "& table": { "--unit": "calc((100cqw - 140px) / 3.5)" },
        },
        "& th, & td": {
          textAlign: "left",
          px: 1.25,
          borderBottom: 1,
          borderColor: "divider",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        },
        "& th": { height: 40 },
        "& td": { height: 36 },
        "& a": {
          color: "inherit",
          textDecoration: "none",
          "&:hover": { textDecoration: "underline" },
        },
      }}
    >
      <table aria-label="Power profiles">
        <thead>
          <tr>
            <th style={{ width: 110 }}>Device type</th>
            <th>Manufacturer</th>
            <th>Model</th>
            <th>Name</th>
            <th>Aliases</th>
            <th style={{ width: 140 }}>Connectivity</th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((profile) => (
            <tr key={profileRowId(profile)}>
              <td>{humanizeIdentifier(profile.deviceType)}</td>
              <td>{profile.manufacturer.fullName}</td>
              <td>
                <Link
                  to={profilePath(profile.manufacturer.dirName, profile.modelId)}
                  state={{ libraryPath: pathname + search }}
                >
                  {profile.modelId}
                </Link>
              </td>
              <td>{profile.name}</td>
              <td>{profile.aliases.join(", ")}</td>
              <td>{profile.deviceSpecs?.connectivity?.map(connectivityLabel).join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Box>
  );
};
