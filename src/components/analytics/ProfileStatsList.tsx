import { Box, Link, List, ListItem, TablePagination, Typography } from "@mui/material";
import { useMemo } from "react";
import { Link as RouterLink } from "react-router";

import type { ProfileStats } from "../../api/analytics.api";
import { useLibraryPagination } from "../../hooks/useLibraryPagination";
import { profilePath } from "../../utils/urlSlugs.mjs";

import { formatAverage, sensorsPerInstallation } from "./profileRanks";

type Props = {
  rows: ProfileStats[];
  manufacturers: Record<string, string>;
};

export const ProfileStatsList = ({ rows, manufacturers }: Props) => {
  const { page, pageSize, setPagination } = useLibraryPagination(rows.length);
  const ranked = useMemo(() => rows.toSorted((a, b) => b.percentage - a.percentage), [rows]);
  const start = page * pageSize;

  if (!rows.length) return <Typography>No profile usage data available.</Typography>;

  return (
    <>
      <List disablePadding aria-label="Profile usage">
        {ranked.slice(start, start + pageSize).map((row) => (
          <ListItem key={`${row.manufacturer}/${row.model}`} divider disableGutters sx={{ gap: 1 }}>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
              {manufacturers[row.manufacturer] || row.manufacturer}{" "}
              <Link component={RouterLink} to={profilePath(row.manufacturer, row.model)}>
                {row.model}
              </Link>
              <Typography variant="body2" color="text.secondary">
                {row.count.toLocaleString()} {row.count === 1 ? "sensor" : "sensors"} ·{" "}
                {row.installation_count.toLocaleString()}{" "}
                {row.installation_count === 1 ? "installation" : "installations"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {formatAverage(sensorsPerInstallation(row))} sensors per installation
              </Typography>
            </Box>
            <Typography component="span" variant="subtitle2">
              {row.percentage.toLocaleString()} %
            </Typography>
          </ListItem>
        ))}
      </List>
      {rows.length > pageSize && (
        <TablePagination
          component="div"
          count={rows.length}
          page={page}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[pageSize]}
          onPageChange={(_, next) => {
            setPagination({ page: next, pageSize });
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </>
  );
};
