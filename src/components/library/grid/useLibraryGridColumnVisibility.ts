import { useMediaQuery } from "@mui/material";
import type { GridColumnVisibilityModel } from "@mui/x-data-grid";
import { useCallback, useMemo, useState } from "react";

import { FILTER_PANEL_WIDTH } from "../filters/filterPanelLayout";

import { ALIASES_MIN_WIDTH, DEVICE_TYPE_MIN_WIDTH } from "./gridLayout";
import { LIBRARY_DATA_GRID_COLUMNS } from "./libraryDataGridColumns";

const COLUMN_VISIBILITY_STORAGE_KEY = "libraryGridColumnVisibility";

export const DEFAULT_LIBRARY_GRID_COLUMN_VISIBILITY: GridColumnVisibilityModel = {
  authors: false,
  colorModes: false,
  measureDevice: false,
  measureMethod: false,
  maxPower: false,
  standbyPower: false,
  standbyPowerOn: false,
  calculationStrategy: false,
  subProfileCount: false,
  updatedAt: false,
  createdAt: false,
  installationCount: false,
  lutQualityScore: false,
};

const knownFields = new Set(LIBRARY_DATA_GRID_COLUMNS.map((column) => column.field));

export const parseStoredColumnVisibility = (stored: string | null): GridColumnVisibilityModel => {
  if (!stored) {
    return DEFAULT_LIBRARY_GRID_COLUMN_VISIBILITY;
  }

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return DEFAULT_LIBRARY_GRID_COLUMN_VISIBILITY;
    }

    const knownBooleanEntries = Object.entries(parsed).filter(
      ([field, visible]) => knownFields.has(field) && typeof visible === "boolean",
    );
    return {
      ...DEFAULT_LIBRARY_GRID_COLUMN_VISIBILITY,
      ...Object.fromEntries(knownBooleanEntries),
    };
  } catch {
    return DEFAULT_LIBRARY_GRID_COLUMN_VISIBILITY;
  }
};

const readStoredColumnVisibility = (): GridColumnVisibilityModel => {
  try {
    return parseStoredColumnVisibility(sessionStorage.getItem(COLUMN_VISIBILITY_STORAGE_KEY));
  } catch {
    return DEFAULT_LIBRARY_GRID_COLUMN_VISIBILITY;
  }
};

export const useLibraryGridColumnVisibility = (panelOpen: boolean) => {
  const panelWidth = panelOpen ? FILTER_PANEL_WIDTH : 0;
  const showAliases = useMediaQuery(`(min-width: ${panelWidth + ALIASES_MIN_WIDTH}px)`);
  const showDeviceType = useMediaQuery(`(min-width: ${panelWidth + DEVICE_TYPE_MIN_WIDTH}px)`);
  const [preferences, setPreferences] = useState(readStoredColumnVisibility);
  const columnVisibilityModel = useMemo<GridColumnVisibilityModel>(
    () => ({
      aliases: showAliases,
      deviceType: showDeviceType,
      ...preferences,
    }),
    [showAliases, showDeviceType, preferences],
  );

  const handleColumnVisibilityChange = useCallback(
    (model: GridColumnVisibilityModel) => {
      // Persist only explicit changes. Hiding aliases to fit the sidebar is temporary.
      const next = { ...preferences };
      for (const field of knownFields) {
        const visible = model[field] ?? true;
        if (visible !== (columnVisibilityModel[field] ?? true)) next[field] = visible;
      }
      setPreferences(next);
      try {
        sessionStorage.setItem(COLUMN_VISIBILITY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // A blocked or full storage area should not make the column picker unusable.
      }
    },
    [columnVisibilityModel, preferences],
  );

  return { columnVisibilityModel, handleColumnVisibilityChange };
};
