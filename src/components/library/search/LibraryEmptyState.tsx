import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { Box, Button, Link, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import type { LibraryFilterActions } from "../../../hooks/useLibraryFilters";
import { DeviceType } from "../../../types/DeviceType";
import {
  FACET_LABELS,
  RANGE_LABELS,
  type LibraryFilters,
  countActiveFilters,
} from "../../../types/LibraryFilters";
import type { PowerProfile } from "../../../types/PowerProfile";
import { findFilterRecovery } from "../../../utils/libraryFiltering";
import { plural } from "../../../utils/plural";
import { ActiveFilterChips } from "../filters/ActiveFilterChips";

const LIGHT_REQUEST_URL =
  "https://github.com/bramstroker/homeassistant-powercalc/discussions/categories/request-light-models";
const CONTRIBUTION_GUIDE_URL = "https://docs.powercalc.nl/contributing/";

export type LibraryEmptyStateProps = LibraryFilterActions & {
  filters: LibraryFilters;
  profiles: PowerProfile[];
};

const recoveryAction = (
  profiles: PowerProfile[],
  filters: LibraryFilters,
  actions: LibraryFilterActions,
) => {
  const recovery = findFilterRecovery(profiles, filters);
  if (!recovery) return null;
  const matches = plural(recovery.count, "match", "matches");
  switch (recovery.kind) {
    case "facet": {
      const { key } = recovery;
      const values = filters.facets[key];
      const label =
        key === "manufacturer" && values.length === 1
          ? `Show ${matches} outside ${values[0]}`
          : `Show ${matches} without the ${FACET_LABELS[key].toLowerCase()} filter`;
      return { keepsQuery: true, label, run: () => actions.setFacet(key, []) };
    }
    case "range":
      return {
        keepsQuery: true,
        label: `Show ${matches} without the ${RANGE_LABELS[recovery.key].toLowerCase()} filter`,
        run: () => actions.setRange(recovery.key, undefined),
      };
    case "date":
      return {
        keepsQuery: true,
        label: `Show ${matches} from all dates`,
        run: () => actions.setDate("createdAfter", undefined),
      };
    case "search":
      return {
        keepsQuery: false,
        label: `Clear search (${plural(recovery.count, "profile")})`,
        run: () => actions.setSearch(""),
      };
  }
};

export const LibraryEmptyState = ({ profiles, filters, ...actions }: LibraryEmptyStateProps) => {
  const activeCount = countActiveFilters(filters);
  const { deviceType } = filters.facets;
  const lightsOnly = deviceType.length === 1 && deviceType[0] === DeviceType.LIGHT;
  const recovery = recoveryAction(profiles, filters, actions);
  const keepSearch = filters.search && recovery?.keepsQuery;
  const { clearAll, ...chipActions } = actions;
  return (
    <Box data-testid="library-empty-state" sx={{ flex: 1, overflowY: "auto", p: { xs: 2, sm: 3 } }}>
      <Paper
        variant="outlined"
        sx={{
          maxWidth: 640,
          mx: "auto",
          mt: { sm: 2 },
          p: { xs: 2, sm: 3 },
          borderRadius: 3,
          overflowWrap: "anywhere",
        }}
      >
        <Stack direction="row" sx={{ gap: 1, alignItems: "center" }}>
          <SearchOffIcon color="primary" />
          <Typography component="h2" variant="h6" sx={{ fontWeight: 750 }}>
            No matching profiles
          </Typography>
        </Stack>
        <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>
          {keepSearch
            ? `The library has results for “${filters.search}”, but a filter is hiding them.`
            : filters.search
              ? `No profiles match “${filters.search}”${activeCount > 1 ? " with these filters" : ""}.`
              : "No profiles match this combination of filters."}
        </Typography>
        {activeCount > 0 && (
          <Stack sx={{ mt: 2, gap: 2 }}>
            <ActiveFilterChips filters={{ ...filters, search: "" }} {...chipActions} />
            <Stack
              direction={{ xs: "column", sm: "row" }}
              sx={{ gap: 0.75, alignItems: { sm: "center" }, flexWrap: "wrap" }}
            >
              <Button
                variant="contained"
                sx={{ textTransform: "none", minHeight: 40 }}
                onClick={recovery?.run ?? clearAll}
              >
                {recovery?.label ?? "Show all profiles"}
              </Button>
              {recovery && activeCount > 1 && (
                <Button sx={{ textTransform: "none", minHeight: 40 }} onClick={clearAll}>
                  Clear all
                </Button>
              )}
            </Stack>
          </Stack>
        )}
        <Box sx={{ mt: 2.5, pt: 2, borderTop: 1, borderColor: "divider" }}>
          <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>
            Still looking for your device?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Try the exact model ID, a model alias, or the barcode on the packaging.
          </Typography>
          <Stack direction="row" sx={{ flexWrap: "wrap", columnGap: 2, mt: 1 }}>
            <Link
              href={CONTRIBUTION_GUIDE_URL}
              target="_blank"
              rel="noopener noreferrer"
              variant="body2"
              sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, minHeight: 36 }}
            >
              Measure and contribute <OpenInNewIcon sx={{ fontSize: 15 }} />
            </Link>
            <Link
              component={RouterLink}
              to={
                "/analytics/profiles?" +
                new URLSearchParams({
                  view: "missing",
                  ...(filters.search ? { q: filters.search } : {}),
                })
              }
              variant="body2"
              sx={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}
            >
              Check missing models
            </Link>
            {lightsOnly && (
              <Link
                href={LIGHT_REQUEST_URL}
                target="_blank"
                rel="noopener noreferrer"
                variant="body2"
                sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, minHeight: 36 }}
              >
                Request a light profile <OpenInNewIcon sx={{ fontSize: 15 }} />
              </Link>
            )}
          </Stack>
          {lightsOnly && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
              Community requests depend on another owner having the exact same physical model.
            </Typography>
          )}
        </Box>
      </Paper>
    </Box>
  );
};
