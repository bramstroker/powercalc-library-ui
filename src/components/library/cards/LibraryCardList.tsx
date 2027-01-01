import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import {
  Box,
  Divider,
  List,
  ListItemButton,
  Stack,
  TablePagination,
  Typography,
} from "@mui/material";
import { Link as RouterLink, useLocation } from "react-router";

import { useLibraryPagination } from "../../../hooks/useLibraryPagination";
import { isRecentlyAdded } from "../../../utils/recency";
import { profilePath } from "../../../utils/urlSlugs.mjs";
import { AliasChips } from "../../profile/AliasChips";
import { DeviceTypeIcon } from "../../profile/DeviceTypeIcon";
import { CompareCheckbox, type Selection } from "../CompareSelection";
import { profileRowId } from "../grid/profileRowId";
import { NewBadge } from "../presentation/NewBadge";
import { EstimatedStandby, type LibraryResult, MatchBadge } from "../presentation/ResultLabels";

export type LibraryCardListProps = {
  rows: LibraryResult[];
  selection?: Selection;
};

/**
 * The phone-sized view of the results. A five-column table needs ~770px, so on a 390px screen the
 * DataGrid could only be read by scrolling sideways; one card per profile fits the width instead.
 */
export const LibraryCardList = ({ rows, selection }: LibraryCardListProps) => {
  const location = useLocation();
  const { page, pageSize, setPagination } = useLibraryPagination(rows.length);
  const start = page * pageSize;
  const visible = rows.slice(start, start + pageSize);

  if (rows.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ p: 3, textAlign: "center" }}>
        No profiles match the current filters
      </Typography>
    );
  }

  return (
    <Box data-testid="library-card-list">
      <List disablePadding>
        {visible.map((profile) => (
          <Box
            component="li"
            key={profileRowId(profile)}
            sx={{ position: "relative", pl: selection ? 5 : 0 }}
          >
            {selection && (
              <Box sx={{ position: "absolute", left: 4, top: 1 }}>
                <CompareCheckbox selection={selection} profile={profile} />
              </Box>
            )}
            <ListItemButton
              component={RouterLink}
              to={profilePath(profile.manufacturer.dirName, profile.modelId)}
              state={{ libraryPath: `${location.pathname}${location.search}` }}
              prefetch="intent"
              sx={{
                alignItems: "flex-start",
                gap: 1.5,
                pt: 1.5,
                pb: profile.aliases.length ? 0.75 : 1.5,
              }}
            >
              <Box sx={{ width: 24, flexShrink: 0, mt: 0.25 }}>
                <DeviceTypeIcon deviceType={profile.deviceType} />
              </Box>

              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ overflowWrap: "anywhere" }}
                >
                  {profile.manufacturer.fullName}
                </Typography>
                <Stack
                  direction="row"
                  sx={{ alignItems: "baseline", flexWrap: "wrap", gap: 0.75, minWidth: 0 }}
                >
                  <Typography
                    component="h2"
                    variant="subtitle2"
                    sx={{ fontWeight: 700, overflowWrap: "anywhere", minWidth: 0 }}
                  >
                    {profile.modelId}
                  </Typography>
                  {isRecentlyAdded(profile) && <NewBadge />}
                  {profile.match && <MatchBadge match={profile.match} />}
                </Stack>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 0.25, overflowWrap: "anywhere" }}
                >
                  {profile.name}
                </Typography>
                <EstimatedStandby profile={profile} />
              </Box>

              <ChevronRightIcon fontSize="small" sx={{ color: "text.secondary", mt: 0.5 }} />
            </ListItemButton>
            {profile.aliases.length > 0 && (
              <Box sx={{ pl: 6.5, pr: 6, pb: 1.5 }}>
                <AliasChips aliases={profile.aliases} maxVisible={2} />
              </Box>
            )}
            <Divider component="div" role="presentation" />
          </Box>
        ))}
      </List>

      {rows.length > pageSize && (
        <TablePagination
          component="div"
          count={rows.length}
          page={page}
          onPageChange={(_event, next) => {
            setPagination({ page: next, pageSize });
            window.scrollTo({ top: 0 });
          }}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[pageSize]}
          labelRowsPerPage=""
        />
      )}
    </Box>
  );
};
