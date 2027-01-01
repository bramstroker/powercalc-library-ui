import FilterListIcon from "@mui/icons-material/FilterList";
import ViewColumnIcon from "@mui/icons-material/ViewColumn";
import { Alert, Badge, Box, Button, Drawer, Link, Stack, Tooltip, Typography } from "@mui/material";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link as RouterLink } from "react-router";

import { useLibrary } from "../../context/LibraryContext";
import { DESKTOP_MEDIA_QUERY, useViewport } from "../../hooks/useIsDesktop";
import { useLibraryFilters } from "../../hooks/useLibraryFilters";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import { countActiveFilters, FACET_KEYS, RANGE_KEYS } from "../../types/LibraryFilters";
import {
  comparisonKey,
  MAX_DEVICES,
  resolveSelection,
  selectionValue,
} from "../../utils/comparisonSelection";
import { applyFilters, identifierMatches } from "../../utils/libraryFiltering";
import { Header } from "../header/Header";
import { PendingResults } from "../shared/PendingResults";

import { LibraryCardList } from "./cards/LibraryCardList";
import { CompareSelection, type Selection } from "./CompareSelection";
import { ActiveFilterChips } from "./filters/ActiveFilterChips";
import { FILTER_PANEL_WIDTH } from "./filters/filterPanelLayout";
import {
  DesktopProfilePreview,
  DesktopFilterPanelSkeleton,
} from "./grid/DesktopLibraryLoadingState";
import { SharedFilterPreview } from "./grid/SharedFilterPreview";
import { librarySortModel, sortLibraryRows } from "./librarySort";
import { MobileLibrarySort } from "./MobileLibrarySort";
import { LibraryEmptyState } from "./search/LibraryEmptyState";
import { LibraryIntroduction } from "./search/LibraryIntroduction";
import { LibrarySearchField } from "./search/LibrarySearchField";

const FilterPanel = lazy(() =>
  import("./filters/FilterPanel").then((module) => ({ default: module.FilterPanel })),
);

const importDesktopGrid = () => import("./grid/DesktopLibraryDataGrid");

const DesktopLibraryDataGrid = lazy(() =>
  importDesktopGrid().then((module) => ({ default: module.DesktopLibraryDataGrid })),
);

// A desktop visitor would otherwise only start fetching the grid chunk once hydration has run.
// Requesting it while this module evaluates overlaps that download with hydration, shortening the
// time for which the CSS-selected desktop loading shell is visible.
if (typeof window !== "undefined" && window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
  void importDesktopGrid();
}

const PANEL_COLLAPSED_STORAGE_KEY = "libraryFilterPanelCollapsed";

export const LibraryGrid = () => {
  const { powerProfiles, powerProfilesBySlugKey } = useLibrary();
  const { filters, ...actions } = useLibraryFilters();
  const viewport = useViewport();
  const isDesktop = viewport === "desktop";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const showColumnsRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(PANEL_COLLAPSED_STORAGE_KEY) === "true");
  }, []);

  const setCollapsedPersisted = useCallback((next: boolean) => {
    setCollapsed(next);
    window.localStorage.setItem(PANEL_COLLAPSED_STORAGE_KEY, String(next));
  }, []);

  const filtered = useMemo(() => applyFilters(powerProfiles, filters), [powerProfiles, filters]);
  const matches = useMemo(
    () => identifierMatches(powerProfiles, filters.search),
    [powerProfiles, filters.search],
  );
  const { searchParams: params, updateSearchParams } = useUrlSearchParams();
  const compare = params.get("compare");
  const selection = useMemo<Selection | undefined>(() => {
    if (compare === null) return;
    return {
      profiles: resolveSelection(compare, powerProfilesBySlugKey).profiles,
      toggle(profile) {
        updateSearchParams((draft) => {
          const { profiles } = resolveSelection(draft.get("compare"), powerProfilesBySlugKey);
          const key = comparisonKey(profile);
          const others = profiles.filter((item) => comparisonKey(item) !== key);
          if (others.length === profiles.length && profiles.length < MAX_DEVICES)
            others.push(profile);
          return { compare: selectionValue(others) };
        });
      },
    };
  }, [compare, powerProfilesBySlugKey, updateSearchParams]);
  const field = params.get("sort");
  const direction = params.get("direction");
  // The server can have cached installation counts before the browser has loaded them.
  // Keep the initial sort options identical until the viewport is known after hydration.
  const usageAvailable =
    viewport !== null && filtered.every((row) => row.usageStats.available !== false);
  // A new model reference resets DataGrid pagination, even if only the page changed.
  const sortModel = useMemo(
    () => librarySortModel(field, direction, usageAvailable),
    [field, direction, usageAvailable],
  );
  const sorted = useMemo(() => sortLibraryRows(filtered, sortModel), [filtered, sortModel]);
  const rows = useMemo(
    () =>
      matches.size
        ? sorted.map((row) => (matches.has(row) ? { ...row, match: matches.get(row) } : row))
        : sorted,
    [matches, sorted],
  );

  // The search field already shows the query and has its own clear button.
  const toolbarFilters = { ...filters, search: "" };
  const activeCount = countActiveFilters(toolbarFilters);

  const filterPanel = (
    <Suspense
      fallback={
        <Box role="status" sx={{ p: 2 }}>
          Loading filters…
        </Box>
      }
    >
      <FilterPanel
        profiles={powerProfiles}
        filters={filters}
        showClearAll={!isDesktop || rows.length > 0}
        onCollapse={isDesktop ? () => setCollapsedPersisted(true) : undefined}
        onClose={isDesktop ? undefined : () => setDrawerOpen(false)}
        {...actions}
      />
    </Suspense>
  );

  return (
    <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <Header
        searchSlot={<LibrarySearchField value={filters.search} onChange={actions.setSearch} />}
        resultCount={rows.length}
        totalCount={powerProfiles.length}
      />

      <Box
        id="main-content"
        tabIndex={-1}
        component="main"
        sx={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "auto minmax(0, 1fr)",
          gridTemplateRows: "auto minmax(0, 1fr)",
          minHeight: 0,
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            gap: 1,
            px: 2,
            py: 1,
            minHeight: 53,
            flexWrap: "wrap",
            gridColumn: 2,
            gridRow: 1,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <LibraryIntroduction
            rows={sorted}
            comparing={!!selection}
            onCompare={() => updateSearchParams({ compare: selection ? null : "select" })}
          />
          <Badge
            badgeContent={activeCount}
            color="primary"
            sx={{
              order: { md: -1 },
              display: { xs: "inline-flex", md: collapsed ? "inline-flex" : "none" },
            }}
          >
            <Button
              size="small"
              sx={{ textTransform: "none", minHeight: 36 }}
              startIcon={<FilterListIcon />}
              onClick={() => {
                if (isDesktop) {
                  setCollapsedPersisted(false);
                } else {
                  setDrawerOpen(true);
                }
              }}
            >
              Filters
            </Button>
          </Badge>

          {!isDesktop && rows.length > 1 && (
            <MobileLibrarySort model={sortModel} usageAvailable={usageAvailable} />
          )}

          {rows.length > 0 && activeCount > 0 && (
            <Box
              sx={{
                minWidth: 0,
                order: 1,
                flexBasis: "100%",
              }}
            >
              <ActiveFilterChips filters={toolbarFilters} {...actions} />
            </Box>
          )}

          {/* Only shown where the header count is hidden, and worded differently from it so the
                two can never collide when locating either. */}
          <Typography
            variant="body2"
            color="text.secondary"
            className="pending-count"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            noWrap
            sx={{ ml: "auto", display: { xs: "block", md: "none" } }}
          >
            {rows.length === powerProfiles.length
              ? `${rows.length} results`
              : `${rows.length} of ${powerProfiles.length} results`}
          </Typography>

          {rows.length > 0 && (
            <Tooltip title="Show/hide columns">
              <Button
                size="small"
                startIcon={<ViewColumnIcon fontSize="small" />}
                aria-label="Show/hide columns"
                onClick={() => showColumnsRef.current?.()}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  textTransform: "none",
                  color: "text.secondary",
                }}
              >
                Columns
              </Button>
            </Tooltip>
          )}
        </Stack>

        <Box sx={{ gridColumn: 1, gridRow: "1 / 3", display: "flex", minHeight: 0 }}>
          {isDesktop ? (
            !collapsed && (
              <Box
                component="aside"
                sx={{
                  width: FILTER_PANEL_WIDTH,
                  flexShrink: 0,
                  overflowY: "auto",
                  borderRight: 1,
                  borderColor: "divider",
                }}
              >
                {filterPanel}
              </Box>
            )
          ) : (
            <>
              {/* CSS shows this only at desktop widths. The prerender therefore has the right
                geometry before JavaScript can determine the viewport. */}
              <DesktopFilterPanelSkeleton />
              <Drawer
                open={drawerOpen}
                onClose={() => {
                  setDrawerOpen(false);
                }}
                slotProps={{
                  paper: {
                    "aria-label": "Filters",
                    sx: { width: 340, maxWidth: "100%", overflow: "hidden" },
                  },
                }}
              >
                <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                  {drawerOpen && filterPanel}
                </Box>
                <Box
                  sx={{
                    p: 2,
                    pb: "max(16px, env(safe-area-inset-bottom))",
                    borderTop: 1,
                    borderColor: "divider",
                  }}
                >
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span aria-live="polite" aria-atomic="true">
                      Show {rows.length} {rows.length === 1 ? "result" : "results"}
                    </span>
                  </Button>
                </Box>
              </Drawer>
            </>
          )}
        </Box>
        <PendingResults
          filters={[
            "q",
            "page",
            "pageSize",
            "sort",
            "direction",
            "createdAfter",
            ...FACET_KEYS,
            ...RANGE_KEYS,
          ].join(" ")}
        >
          <SharedFilterPreview profiles={powerProfiles} />
        </PendingResults>
        <Box
          sx={{ gridColumn: 2, gridRow: 2, minWidth: 0, display: "flex", flexDirection: "column" }}
        >
          {selection && <CompareSelection {...selection} />}
          {matches.size > 1 && (
            <Alert severity="warning" role="status" sx={{ py: 0, borderRadius: 0 }}>
              <strong>{matches.size} profiles match this identifier.</strong> Check the model ID on
              the device label or in Home Assistant under Settings → Devices &amp; services →
              Devices.{" "}
              {filtered.filter((row) => matches.has(row)).length < matches.size && (
                <Link
                  component={RouterLink}
                  to={`/?${new URLSearchParams({ q: filters.search, ...(compare ? { compare } : {}) })}`}
                  color="inherit"
                >
                  Show all matches
                </Link>
              )}
            </Alert>
          )}
          {rows.length === 0 ? (
            <LibraryEmptyState profiles={powerProfiles} filters={filters} {...actions} />
          ) : (
            <>
              {/* Both viewport slots exist in the prerender and CSS selects the right one
                  immediately. JavaScript still mounts only the expensive result component for
                  the active width. */}
              <Box sx={{ display: { xs: "none", md: "flex" }, flex: 1, minHeight: 0 }}>
                {isDesktop ? (
                  <Suspense fallback={<DesktopProfilePreview rows={rows} />}>
                    <DesktopLibraryDataGrid
                      selection={selection}
                      panelOpen={!collapsed}
                      rows={rows}
                      sortModel={sortModel}
                      usageAvailable={usageAvailable}
                      showColumnsRef={showColumnsRef}
                    />
                  </Suspense>
                ) : (
                  viewport === null && <DesktopProfilePreview rows={rows} />
                )}
              </Box>
              <Box sx={{ display: { xs: "block", md: "none" } }}>
                {!isDesktop && <LibraryCardList rows={rows} selection={selection} />}
              </Box>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};
