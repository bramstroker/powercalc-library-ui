import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import { Box, IconButton } from "@mui/material";

import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";

import { librarySortColumns, type LibrarySortModel } from "./librarySort";

type Props = {
  model: LibrarySortModel;
  usageAvailable: boolean;
};

export const MobileLibrarySort = ({ model, usageAvailable }: Props) => {
  const { updateSearchParams } = useUrlSearchParams();
  const order = model[0];
  const ascending = order?.sort === "asc";

  return (
    <Box
      sx={{
        display: { xs: "flex", md: "none" },
        alignItems: "center",
        flex: 1,
        minWidth: order ? 94 : 72,
      }}
    >
      <Box
        component="select"
        aria-label="Sort profiles by"
        value={order?.field ?? ""}
        onChange={(event) => {
          const field = event.target.value;
          const descending = ["installationCount", "createdAt", "updatedAt"].includes(field);
          updateSearchParams({
            sort: field || null,
            direction: field ? (descending ? "desc" : "asc") : null,
            page: null,
          });
        }}
        sx={{
          typography: "body2",
          color: "primary.main",
          fontWeight: 600,
          bgcolor: "background.paper",
          border: 0,
          minWidth: 0,
          minHeight: 36,
          fieldSizing: "content",
          maxWidth: order ? "max(32vw, 5rem)" : "4.5rem",
          textOverflow: "ellipsis",
        }}
      >
        <option value="">Sort by</option>
        {Object.entries(librarySortColumns).map(([field, column]) =>
          field === "installationCount" && !usageAvailable ? null : (
            <option key={field} value={field}>
              {column.label}
            </option>
          ),
        )}
      </Box>
      {order && (
        <IconButton
          size="small"
          color="primary"
          aria-label={ascending ? "Sort descending" : "Sort ascending"}
          onClick={() => updateSearchParams({ direction: ascending ? "desc" : "asc", page: null })}
        >
          {ascending ? (
            <ArrowUpwardIcon fontSize="small" />
          ) : (
            <ArrowDownwardIcon fontSize="small" />
          )}
        </IconButton>
      )}
    </Box>
  );
};
