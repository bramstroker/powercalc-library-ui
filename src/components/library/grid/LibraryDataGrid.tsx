import type {
  GridColDef,
  GridRowHeightParams,
  GridRowParams,
  GridSortModel,
} from "@mui/x-data-grid";
import { DataGrid } from "@mui/x-data-grid";
import type { GridApiCommunity } from "@mui/x-data-grid/internals";
import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";

import { useLibraryPagination } from "../../../hooks/useLibraryPagination";
import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import type { PowerProfile } from "../../../types/PowerProfile";
import { profilePath } from "../../../utils/urlSlugs.mjs";
import { CompareCheckbox, type Selection } from "../CompareSelection";
import type { LibraryResult } from "../presentation/ResultLabels";

import { LIBRARY_DATA_GRID_COLUMNS } from "./libraryDataGridColumns";
import { profileRowId } from "./profileRowId";
import { useLibraryGridColumnVisibility } from "./useLibraryGridColumnVisibility";

export type LibraryDataGridProps = {
  rows: LibraryResult[];
  selection?: Selection;
  panelOpen: boolean;
  sortModel: GridSortModel;
  usageAvailable: boolean;
  /** Lets the surrounding action bar open the column picker without a grid toolbar of its own. */
  apiRef: React.RefObject<GridApiCommunity | null>;
};

const resultHeight = ({ model }: GridRowHeightParams) =>
  model.match || (model.standbyPowerEstimated && model.standbyPower != null) ? 58 : null;

export const LibraryDataGrid = ({
  rows,
  selection,
  panelOpen,
  apiRef,
  sortModel,
  usageAvailable,
}: LibraryDataGridProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { page, pageSize, setPagination } = useLibraryPagination(rows.length);
  const { updateSearchParams } = useUrlSearchParams();
  const columns = useMemo(() => {
    const fields: GridColDef<PowerProfile>[] = LIBRARY_DATA_GRID_COLUMNS.map((column) =>
      column.field === "installationCount" ? { ...column, sortable: usageAvailable } : column,
    );
    if (selection)
      fields.unshift({
        field: "compare",
        headerName: "Pick",
        width: 56,
        sortable: false,
        hideable: false,
        filterable: false,
        resizable: false,
        align: "center",
        headerAlign: "center",
        renderCell: ({ row, tabIndex }) => (
          <CompareCheckbox profile={row} tabIndex={tabIndex} selection={selection} />
        ),
      });
    return fields;
  }, [usageAvailable, selection]);
  const { columnVisibilityModel, handleColumnVisibilityChange } =
    useLibraryGridColumnVisibility(panelOpen);

  const handleRowClick = useCallback(
    (params: GridRowParams<PowerProfile>) => {
      void navigate(profilePath(params.row.manufacturer.dirName, params.row.modelId), {
        state: { libraryPath: `${location.pathname}${location.search}` },
      });
    },
    [location.pathname, location.search, navigate],
  );

  return (
    <DataGrid
      apiRef={apiRef}
      rows={rows}
      columns={columns}
      getRowId={profileRowId}
      getRowHeight={resultHeight}
      onRowClick={handleRowClick}
      columnVisibilityModel={columnVisibilityModel}
      onColumnVisibilityModelChange={handleColumnVisibilityChange}
      paginationModel={{ page, pageSize }}
      onPaginationModelChange={setPagination}
      // LibraryGrid already sorted the full result set for both layouts.
      sortingMode="server"
      sortModel={sortModel}
      onSortModelChange={(model) => {
        updateSearchParams({
          sort: model[0]?.field ?? null,
          direction: model[0]?.sort ?? null,
          page: null,
        });
      }}
      hideFooter={rows.length <= 1}
      pageSizeOptions={[25, 50, 100]}
      density="compact"
      disableColumnMenu
      disableRowSelectionOnClick
      rowSelection={false}
      sx={{
        border: 0,
        "& .MuiDataGrid-row": { cursor: "pointer" },
        "& .MuiDataGrid-columnHeaderTitle": { fontWeight: 700 },
      }}
      localeText={{ noRowsLabel: "No profiles match the current filters" }}
      aria-label="Power profiles"
    />
  );
};
