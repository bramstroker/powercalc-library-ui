import { Box, Button, Stack, Typography } from "@mui/material";
import { useMemo } from "react";

import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import type { PowerProfile, ProfileSummary } from "../../types/PowerProfile";
import { facetValueLabel } from "../../utils/facetValueLabel";
import { createProfileMatcher } from "../../utils/libraryFiltering";
import { plural } from "../../utils/plural";
import { PROFILE_SORT_OPTIONS, sortProfiles } from "../../utils/profileSort";
import { ProfileCardGrid } from "../library/cards/ProfileCardGrid";
import { PendingResults } from "../shared/PendingResults";
import { ResponsiveFilters } from "../shared/ResponsiveFilters";

export type CategoryProfile = ProfileSummary & Pick<PowerProfile, "deviceSpecs">;

const distinct = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, "en"));

const categoryFilters = (profiles: CategoryProfile[]) => {
  const readings = profiles.flatMap((p) => (p.standbyPower == null ? [] : [p.standbyPower]));
  const filters = [
    {
      key: "manufacturer",
      label: "Manufacturer",
      options: distinct(profiles.map((p) => p.manufacturer.fullName)),
    },
    {
      key: "socket",
      label: "Socket",
      options: distinct(profiles.flatMap((p) => p.deviceSpecs?.socket ?? [])),
    },
    {
      key: "connectivity",
      label: "Connectivity",
      options: distinct(profiles.flatMap((p) => p.deviceSpecs?.connectivity ?? [])),
    },
    {
      key: "standbyMax",
      label: "Standby power",
      options: [0.1, 0.25, 0.5, 1, 2, 5, 10]
        .filter((limit) => readings.some((w) => w <= limit) && readings.some((w) => w > limit))
        .map(String),
    },
  ] as const;
  return filters.filter(({ key, options }) => options.length > (key === "standbyMax" ? 0 : 1));
};

export const CategoryProfiles = ({ profiles }: { profiles: CategoryProfile[] }) => {
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const filters = useMemo(() => categoryFilters(profiles), [profiles]);
  const query = searchParams.get("q") ?? "";
  const sortParam = searchParams.get("sort");
  const hasStandby = profiles.some((p) => p.standbyPower != null);
  const sort =
    PROFILE_SORT_OPTIONS.find(({ value }) => value === sortParam)?.value ??
    (hasStandby && sortParam === "standby" ? "standby" : "");

  // Ignore stale facet values in shared links when the catalogue changes.
  const selected = filters.map(({ key, label, options }) => {
    const value = searchParams.get(key) ?? "";
    return { key, label, options, value: options.includes(value) ? value : "" };
  });
  const active = selected.filter((filter) => filter.value);
  const filtered = query.trim() !== "" || active.length > 0;
  const matches = createProfileMatcher(query);
  const rows = profiles.filter(
    (profile) =>
      matches(profile) &&
      active.every(({ key, value }) => {
        switch (key) {
          case "manufacturer":
            return profile.manufacturer.fullName === value;
          case "socket":
            return profile.deviceSpecs?.socket?.includes(value);
          case "connectivity":
            return profile.deviceSpecs?.connectivity?.some((protocol) => protocol === value);
          case "standbyMax":
            return profile.standbyPower != null && profile.standbyPower <= Number(value);
        }
      }),
  );
  const visible =
    sort === "standby"
      ? rows.sort((a, b) => (a.standbyPower ?? Infinity) - (b.standbyPower ?? Infinity))
      : sort
        ? sortProfiles(rows, sort)
        : rows;
  const clear = () =>
    updateSearchParams({
      q: null,
      manufacturer: null,
      socket: null,
      connectivity: null,
      standbyMax: null,
    });

  return (
    <Box component="section" aria-labelledby="category-profiles-heading">
      {(profiles.length > 1 || filtered) && (
        <Box
          sx={{
            display: "flex",
            gap: { xs: 1, md: 1.5 },
            alignItems: "end",
            flexWrap: "wrap",
            mb: 2,
            "& label": {
              display: "flex",
              flexDirection: "column",
              gap: 0.5,
              flex: "1 1 8rem",
              minWidth: 0,
              typography: "body2",
              color: "text.secondary",
            },
            "& .category-search": { flexBasis: { xs: "100%", md: "15rem" } },
            "& input, & select": {
              height: 40,
              px: 1,
              minWidth: 0,
              font: "inherit",
              fontSize: "1rem",
              color: "text.primary",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
            },
          }}
        >
          <label className="category-search">
            Search within this category
            <input
              type="search"
              name="q"
              placeholder="Brand, model or barcode"
              value={query}
              onChange={(e) => updateSearchParams({ q: e.target.value || null })}
            />
          </label>
          {selected.length > 0 && (
            <ResponsiveFilters
              activeCount={active.length}
              resultCount={visible.length}
              onClear={() =>
                updateSearchParams(Object.fromEntries(active.map(({ key }) => [key, null])))
              }
            >
              {selected.map(({ key, label, options, value }) => (
                <label key={key}>
                  {label}
                  <select
                    value={value}
                    onChange={(e) => updateSearchParams({ [key]: e.target.value || null })}
                  >
                    <option value="">All</option>
                    {options.map((option) => (
                      <option value={option} key={option}>
                        {key === "standbyMax" ? `≤ ${option} W` : facetValueLabel(key, option)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </ResponsiveFilters>
          )}
          <label>
            Sort by
            <select
              value={sort}
              onChange={(e) => updateSearchParams({ sort: e.target.value || null })}
            >
              <option value="">Library order</option>
              {PROFILE_SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
              {hasStandby && <option value="standby">Lowest standby</option>}
            </select>
          </label>
        </Box>
      )}
      <PendingResults filters="q sort manufacturer socket connectivity standbyMax" />
      <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5, mb: 2 }}>
        <Typography
          id="category-profiles-heading"
          variant="h5"
          component="h2"
          sx={{ fontWeight: 700, fontSize: { xs: "1.1rem", md: "1.35rem" } }}
        >
          <span role="status">
            {filtered
              ? `Showing ${visible.length} of ${plural(profiles.length, "profile")}`
              : plural(profiles.length, "profile")}
          </span>
        </Typography>
        {filtered && (
          <Button size="small" onClick={clear}>
            Clear filters
          </Button>
        )}
      </Stack>
      {visible.length ? (
        <ProfileCardGrid
          profiles={visible}
          showListedManufacturer
          data-testid="category-profile-list"
        />
      ) : (
        <Typography color="text.secondary">No profiles match your search or filters.</Typography>
      )}
    </Box>
  );
};
