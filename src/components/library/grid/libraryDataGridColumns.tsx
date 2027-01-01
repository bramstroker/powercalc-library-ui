import { Box, Link, Stack } from "@mui/material";
import type { GridColDef, GridRenderCellParams } from "@mui/x-data-grid";
import { Link as RouterLink, useLocation } from "react-router";

import type { ColorMode } from "../../../types/ColorMode";
import type { Connectivity, PowerProfile } from "../../../types/PowerProfile";
import { isRecentlyAdded } from "../../../utils/recency";
import { authorPath, profilePath } from "../../../utils/urlSlugs.mjs";
import { AliasChips } from "../../profile/AliasChips";
import { DeviceTypeIcon } from "../../profile/DeviceTypeIcon";
import { librarySortColumns } from "../librarySort";
import { ColorModeIcons } from "../presentation/ColorModeIcons";
import { ConnectivityIcons } from "../presentation/ConnectivityIcons";
import { NewBadge } from "../presentation/NewBadge";
import { QualityBadge } from "../presentation/QualityBadge";
import { EstimatedStandby, type LibraryResult, MatchBadge } from "../presentation/ResultLabels";

const ProfileModelLink = ({ profile }: { profile: PowerProfile }) => {
  const location = useLocation();

  return (
    <Link
      component={RouterLink}
      to={profilePath(profile.manufacturer.dirName, profile.modelId)}
      state={{ libraryPath: `${location.pathname}${location.search}` }}
      prefetch="intent"
      underline="hover"
      color="inherit"
      sx={{ overflow: "hidden", textOverflow: "ellipsis" }}
      title={profile.modelId}
      onClick={(event) => event.stopPropagation()}
    >
      {profile.modelId}
    </Link>
  );
};

export const LIBRARY_DATA_GRID_COLUMNS: GridColDef<PowerProfile>[] = [
  {
    field: "deviceType",
    headerName: librarySortColumns.deviceType.label,
    width: 110,
    align: "center",
    headerAlign: "center",
    // The value stays the raw string so sorting and the column picker still behave.
    renderCell: ({ value }: GridRenderCellParams<PowerProfile, string>) => (
      <DeviceTypeIcon deviceType={value ?? ""} />
    ),
  },
  {
    field: "manufacturer",
    headerName: librarySortColumns.manufacturer.label,
    flex: 1,
    minWidth: 128,
    maxWidth: 180,
    valueGetter: (_value, row) => librarySortColumns.manufacturer.value(row),
  },
  {
    field: "modelId",
    headerName: librarySortColumns.modelId.label,
    flex: 1,
    minWidth: 140,
    renderCell: ({ row }: GridRenderCellParams<LibraryResult, string>) => (
      <Stack
        sx={{
          justifyContent: "center",
          alignItems: "flex-start",
          height: "100%",
          lineHeight: 1.5,
          gap: 0.25,
        }}
      >
        <Stack direction="row" sx={{ alignItems: "center", maxWidth: "100%", gap: 1 }}>
          <ProfileModelLink profile={row} />
          {isRecentlyAdded(row) && <NewBadge />}
        </Stack>
        {row.match && <MatchBadge match={row.match} />}
      </Stack>
    ),
  },
  {
    field: "name",
    headerName: librarySortColumns.name.label,
    flex: 1.5,
    minWidth: 180,
    renderCell: ({ row }) =>
      row.standbyPowerEstimated && row.standbyPower != null ? (
        <Stack sx={{ justifyContent: "center", height: "100%", lineHeight: 1.5 }}>
          <Box
            component="span"
            title={row.name}
            sx={{ overflow: "hidden", textOverflow: "ellipsis" }}
          >
            {row.name}
          </Box>
          <EstimatedStandby profile={row} />
        </Stack>
      ) : (
        row.name
      ),
  },
  {
    field: "aliases",
    headerName: "Aliases",
    flex: 1,
    minWidth: 160,
    sortable: false,
    renderCell: ({ value }: GridRenderCellParams<PowerProfile, string[]>) => (
      // AliasChips renders a fragment, so the cell needs its own flex box to centre the chips.
      <Box sx={{ display: "flex", alignItems: "center", height: "100%", overflow: "hidden" }}>
        <AliasChips aliases={value ?? []} />
      </Box>
    ),
  },
  {
    field: "colorModes",
    headerName: "Color modes",
    width: 160,
    sortable: false,
    renderCell: ({ value }: GridRenderCellParams<PowerProfile, ColorMode[]>) => (
      <ColorModeIcons colorModes={value ?? []} />
    ),
  },
  {
    field: "connectivity",
    headerName: "Connectivity",
    width: 140,
    sortable: false,
    valueGetter: (_value, row): Connectivity[] => row.deviceSpecs?.connectivity ?? [],
    renderCell: ({ value }: GridRenderCellParams<PowerProfile, Connectivity[]>) => (
      <ConnectivityIcons connectivity={value ?? []} />
    ),
  },
  {
    field: "authors",
    headerName: librarySortColumns.authors.label,
    width: 160,
    valueGetter: (_value, row) => librarySortColumns.authors.value(row),
    renderCell: ({ row }: GridRenderCellParams<PowerProfile>) => (
      <Stack
        direction="row"
        sx={{ alignItems: "center", gap: 0.5, height: "100%", overflow: "hidden" }}
      >
        {row.authors.map((author, index) => (
          <Link
            key={author.githubUsername || `${author.name}-${index}`}
            component={RouterLink}
            to={authorPath(author.githubUsername)}
            prefetch="intent"
            onClick={(event) => {
              // Keep the row click from navigating to the profile instead.
              event.stopPropagation();
            }}
          >
            {author.name}
          </Link>
        ))}
      </Stack>
    ),
  },
  {
    field: "measureMethod",
    headerName: librarySortColumns.measureMethod.label,
    width: 150,
  },
  {
    field: "measureDevice",
    headerName: librarySortColumns.measureDevice.label,
    width: 180,
  },
  {
    field: "standbyPower",
    headerName: librarySortColumns.standbyPower.label,
    type: "number",
    width: 140,
    renderCell: ({ row, formattedValue }) =>
      row.standbyPowerEstimated && row.standbyPower != null
        ? `${formattedValue} (estimated)`
        : formattedValue,
  },
  {
    field: "standbyPowerOn",
    headerName: librarySortColumns.standbyPowerOn.label,
    type: "number",
    width: 150,
  },
  {
    field: "maxPower",
    headerName: librarySortColumns.maxPower.label,
    type: "number",
    width: 120,
  },
  {
    field: "updatedAt",
    headerName: librarySortColumns.updatedAt.label,
    type: "dateTime",
    width: 180,
  },
  {
    field: "createdAt",
    headerName: librarySortColumns.createdAt.label,
    type: "dateTime",
    width: 180,
  },
  {
    field: "calculationStrategy",
    headerName: librarySortColumns.calculationStrategy.label,
    width: 160,
  },
  {
    field: "subProfileCount",
    headerName: librarySortColumns.subProfileCount.label,
    type: "number",
    width: 120,
  },
  {
    field: "installationCount",
    headerName: librarySortColumns.installationCount.label,
    type: "number",
    width: 130,
    valueGetter: (_value, row) => librarySortColumns.installationCount.value(row),
  },
  {
    field: "lutQualityScore",
    headerName: librarySortColumns.lutQualityScore.label,
    type: "number",
    width: 130,
    align: "center",
    headerAlign: "center",
    // Numeric so sorting ranks the rough profiles together; the chip only colours the readout.
    valueGetter: (_value, row) => librarySortColumns.lutQualityScore.value(row),
    renderCell: ({ value }: GridRenderCellParams<PowerProfile, number>) => (
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
        <QualityBadge score={value} />
      </Box>
    ),
  },
];
