import SearchIcon from "@mui/icons-material/Search";
import { Box, Chip, InputAdornment, Stack, TextField, Typography } from "@mui/material";

import type { ProfileSummary } from "../../../types/PowerProfile";
import { numberFormat } from "../../../utils/formatters";
import { plural } from "../../../utils/plural";
import { humanizeIdentifier } from "../../../utils/profilePresentation";
import {
  parseProfileSort,
  PROFILE_SORT_OPTIONS,
  type ProfileSort,
} from "../../../utils/profileSort";
import { ProfileCardGrid } from "../../library/cards/ProfileCardGrid";
import { getDeviceTypeIcon } from "../../profile/DeviceTypeIcon";
import { ProfileSortControl } from "../../profile/ProfileSortControl";
import { PendingResults } from "../../shared/PendingResults";
import { ResponsiveFilters } from "../../shared/ResponsiveFilters";

import type { DeviceTypeCount } from "./useManufacturerViewModel";

export type ManufacturerProfilesProps = {
  manufacturerName: string;
  deviceType: string | null;
  deviceTypeCounts: DeviceTypeCount[];
  isFiltered: boolean;
  onDeviceTypeChange: (deviceType: string | null) => void;
  onSearchChange: (search: string) => void;
  onSortChange: (sort: ProfileSort) => void;
  profileCount: number;
  profiles: ProfileSummary[];
  search: string;
  showDeviceTypeFilter: boolean;
  showProfileSearch: boolean;
  sort: ProfileSort;
};

export const ManufacturerProfiles = ({
  manufacturerName,
  deviceType,
  deviceTypeCounts,
  isFiltered,
  onDeviceTypeChange,
  onSearchChange,
  onSortChange,
  profileCount,
  profiles,
  search,
  showDeviceTypeFilter,
  showProfileSearch,
  sort,
}: ManufacturerProfilesProps) => (
  <Box component="section">
    <Typography
      variant="h5"
      component="h2"
      sx={{ fontWeight: 700, fontSize: { xs: "1.1rem", md: "1.35rem" }, mb: 2 }}
    >
      <span role="status" className="pending-count">
        {isFiltered
          ? `Showing ${numberFormat.format(profiles.length)} of ${plural(profileCount, "profile")}`
          : `${plural(profileCount, "profile")} across ${plural(deviceTypeCounts.length, "device type")}`}
      </span>
    </Typography>
    <Stack
      direction="row"
      sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5, mb: profileCount > 1 ? 2 : 0 }}
    >
      {showProfileSearch && (
        <TextField
          name="q"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={`Search within ${manufacturerName}`}
          size="small"
          fullWidth
          slotProps={{
            htmlInput: { "aria-label": `Search within ${manufacturerName}` },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
          sx={{ flex: { xs: "1 1 100%", md: "1 1 200px" }, maxWidth: { md: 360 }, minWidth: 0 }}
        />
      )}

      {showDeviceTypeFilter && (
        <ResponsiveFilters
          resultCount={profiles.length}
          activeCount={deviceType ? 1 : 0}
          onClear={() => onDeviceTypeChange(null)}
        >
          <Stack
            direction="row"
            useFlexGap
            sx={{ flexWrap: "wrap", gap: 1, order: 1, flexBasis: "100%" }}
            data-testid="manufacturer-device-type-filter"
          >
            <Chip
              label="All"
              size="small"
              aria-pressed={deviceType === null}
              color={deviceType === null ? "primary" : "default"}
              variant={deviceType === null ? "filled" : "outlined"}
              onClick={() => onDeviceTypeChange(null)}
            />
            {deviceTypeCounts.map(({ deviceType: type, count }) => {
              const DeviceIcon = getDeviceTypeIcon(type);
              const selected = deviceType === type;
              return (
                <Chip
                  key={type}
                  icon={DeviceIcon ? <DeviceIcon /> : undefined}
                  label={`${humanizeIdentifier(type)} (${numberFormat.format(count)})`}
                  size="small"
                  aria-pressed={selected}
                  color={selected ? "primary" : "default"}
                  variant={selected ? "filled" : "outlined"}
                  onClick={() => onDeviceTypeChange(selected ? null : type)}
                />
              );
            })}
          </Stack>
        </ResponsiveFilters>
      )}
      {profileCount > 1 && (
        <>
          <Box sx={{ display: { xs: "none", md: "block" } }}>
            <ProfileSortControl value={sort} label="Sort profiles" onChange={onSortChange} />
          </Box>
          <Box
            component="label"
            sx={{
              display: { xs: "flex", md: "none" },
              flex: 1,
              alignItems: "center",
              gap: 1,
              typography: "body2",
              color: "text.secondary",
            }}
          >
            Sort by
            <Box
              component="select"
              value={sort}
              onChange={(event) => onSortChange(parseProfileSort(event.target.value))}
              sx={{
                flex: 1,
                minWidth: 0,
                minHeight: 40,
                px: 1,
                bgcolor: "background.paper",
                color: "text.primary",
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
                fontSize: "1rem",
              }}
            >
              {PROFILE_SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Box>
          </Box>
        </>
      )}
    </Stack>

    <PendingResults filters="q deviceType sort" />
    {profiles.length === 0 ? (
      <Typography color="text.secondary" sx={{ p: 3, textAlign: "center" }}>
        No profiles match the current filters.
      </Typography>
    ) : (
      <ProfileCardGrid data-testid="manufacturer-profile-list" profiles={profiles} />
    )}
  </Box>
);
