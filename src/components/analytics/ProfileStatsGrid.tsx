import { Link as MuiLink } from "@mui/material";
import type { GridColDef, GridRenderCellParams } from "@mui/x-data-grid";
import { DataGrid } from "@mui/x-data-grid";
import { useMemo } from "react";
import { Link as RouterLink } from "react-router";

import type { ProfileStats } from "../../api/analytics.api";
import { profilePath } from "../../utils/urlSlugs.mjs";

import { formatAverage, sensorsPerInstallation } from "./profileRanks";

type Props = {
  rows: ProfileStats[];
  manufacturers: Record<string, string>;
};

export const ProfileStatsGrid = ({ rows, manufacturers }: Props) => {
  const columns = useMemo<GridColDef<ProfileStats>[]>(
    () => [
      {
        field: "manufacturer",
        type: "string",
        headerName: "Manufacturer",
        flex: 1.5,
        minWidth: 150,
        valueFormatter: (value: string) => {
          return manufacturers[value] || value;
        },
      },
      {
        field: "model",
        type: "string",
        headerName: "Model",
        flex: 1.5,
        minWidth: 150,
        renderCell: (params: GridRenderCellParams<ProfileStats, string>) => {
          return (
            <MuiLink
              component={RouterLink}
              sx={{ display: "inline-block", minHeight: 24, minWidth: 24 }}
              to={profilePath(params.row.manufacturer, params.row.model)}
            >
              {params.value}
            </MuiLink>
          );
        },
      },
      {
        field: "count",
        type: "number",
        headerName: "Sensors",
        description: "Powercalc sensors using this profile.",
        flex: 1.5,
        minWidth: 150,
      },
      {
        field: "installation_count",
        type: "number",
        headerName: "Installations",
        description: "Reporting installations with at least one sensor using this profile.",
        flex: 1.5,
        minWidth: 150,
      },
      {
        field: "percentage",
        type: "number",
        headerName: "Share of installations",
        description: "Percentage of reporting installations using this profile.",
        flex: 1.5,
        minWidth: 190,
        valueFormatter: (value?: number) => {
          if (value == null) {
            return "";
          }
          return `${value.toLocaleString()} %`;
        },
      },
      {
        field: "average",
        type: "number",
        headerName: "Sensors / installation",
        description: "Average for installations using this profile.",
        flex: 1.5,
        minWidth: 190,
        valueGetter: (_, row) => sensorsPerInstallation(row),
        valueFormatter: formatAverage,
      },
    ],
    [manufacturers],
  );
  return (
    <DataGrid
      rows={rows}
      columns={columns}
      getRowClassName={(params) => (params.indexRelativeToCurrentPage % 2 === 0 ? "even" : "odd")}
      initialState={{
        pagination: { paginationModel: { pageSize: 50 } },
        sorting: {
          sortModel: [{ field: "percentage", sort: "desc" }],
        },
      }}
      disableColumnResize
      density="compact"
      getRowId={(row) => `${row.manufacturer}/${row.model}`}
      sx={{
        "& .MuiDataGrid-columnHeaderTitle": {
          fontWeight: "bold",
        },
      }}
      slotProps={{
        filterPanel: {
          filterFormProps: {
            logicOperatorInputProps: {
              variant: "outlined",
              size: "small",
            },
            columnInputProps: {
              variant: "outlined",
              size: "small",
              sx: { mt: "auto" },
            },
            operatorInputProps: {
              variant: "outlined",
              size: "small",
              sx: { mt: "auto" },
            },
            valueInputProps: {
              InputComponentProps: {
                variant: "outlined",
                size: "small",
              },
            },
          },
        },
      }}
    />
  );
};
