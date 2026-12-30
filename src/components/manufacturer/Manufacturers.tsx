import { Stack, Tooltip, Typography } from "@mui/material";
import Grid from "@mui/material/Grid";
import { useMemo } from "react";

import { useLibrary } from "../../context/LibraryContext";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import type { Manufacturer } from "../../types/PowerProfile";
import { plural } from "../../utils/plural";
import { humanizeIdentifier } from "../../utils/profilePresentation";
import { compactSearchText, manufacturerSearchAliases } from "../../utils/searchText";
import { manufacturerPath } from "../../utils/urlSlugs.mjs";
import { getDeviceTypeIcon } from "../profile/DeviceTypeIcon";
import { DirectoryCard } from "../shared/directory/DirectoryCard";
import { DirectoryEmpty } from "../shared/directory/DirectoryEmpty";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { DirectoryToolbar, directorySortOptions } from "../shared/directory/DirectoryToolbar";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";

import { ManufacturerLogo } from "./logo/ManufacturerLogo";

type ManufacturerSummary = {
  manufacturer: Manufacturer;
  profileCount: number;
  deviceTypes: string[];
};

type SortKey = "profiles" | "name";

const SORT_KEYS: SortKey[] = ["profiles", "name"];
const DEFAULT_SORT: SortKey = "profiles";

/** Query-string keys, so the index survives a share, a reload and a trip to a manufacturer page. */
const PARAM = { search: "q", sort: "sort" } as const;

export const Manufacturers = () => {
  const { powerProfiles, manufacturers } = useLibrary();
  const { searchParams, updateSearchParams } = useUrlSearchParams();

  const search = searchParams.get(PARAM.search) ?? "";
  const searchTerm = compactSearchText(search);
  const sortParam = searchParams.get(PARAM.sort) as SortKey | null;
  const sort: SortKey = sortParam && SORT_KEYS.includes(sortParam) ? sortParam : DEFAULT_SORT;

  const summaries = useMemo<ManufacturerSummary[]>(() => {
    const counts = new Map<string, { profileCount: number; deviceTypes: Set<string> }>();
    for (const profile of powerProfiles) {
      const entry = counts.get(profile.manufacturer.dirName) ?? {
        profileCount: 0,
        deviceTypes: new Set<string>(),
      };
      entry.profileCount += 1;
      entry.deviceTypes.add(profile.deviceType);
      counts.set(profile.manufacturer.dirName, entry);
    }

    return Object.values(manufacturers).map((manufacturer) => {
      const entry = counts.get(manufacturer.dirName);
      return {
        manufacturer,
        profileCount: entry?.profileCount ?? 0,
        deviceTypes: [...(entry?.deviceTypes ?? [])].sort((a, b) => a.localeCompare(b)),
      };
    });
  }, [powerProfiles, manufacturers]);

  const visible = useMemo(() => {
    const matched = summaries.flatMap((summary) => {
      const { manufacturer } = summary;
      const nameMatches = compactSearchText(manufacturer.fullName).includes(searchTerm);
      const alias = nameMatches
        ? undefined
        : manufacturerSearchAliases(manufacturer).find((name) =>
            compactSearchText(name).includes(searchTerm),
          );
      return nameMatches || alias ? [{ ...summary, alias }] : [];
    });

    return matched.sort((a, b) =>
      sort === "name"
        ? a.manufacturer.fullName.localeCompare(b.manufacturer.fullName)
        : b.profileCount - a.profileCount ||
          a.manufacturer.fullName.localeCompare(b.manufacturer.fullName),
    );
  }, [summaries, searchTerm, sort]);

  return (
    <>
      <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "Manufacturers" }]} />
      <DirectoryHeader
        title="Manufacturers"
        summary={`${plural(summaries.length, "manufacturer")}, ${plural(powerProfiles.length, "profile")}`}
      />
      <DirectoryToolbar
        searchLabel="Search manufacturers"
        search={search}
        onSearch={(value) => updateSearchParams({ [PARAM.search]: value || null })}
        options={directorySortOptions}
        sort={sort}
        onSort={(next) => updateSearchParams({ [PARAM.sort]: next === DEFAULT_SORT ? null : next })}
        status={searchTerm ? plural(visible.length, "matching manufacturer") : null}
      />
      {visible.length === 0 ? (
        <DirectoryEmpty
          title="No manufacturers found"
          description={`No manufacturers match "${search}"`}
          onReset={() => updateSearchParams({ [PARAM.search]: null })}
        />
      ) : (
        <Grid container spacing={2} data-testid="manufacturer-list">
          {visible.map(({ manufacturer, profileCount, deviceTypes, alias }) => (
            <Grid key={manufacturer.dirName} size={{ xs: 12, sm: 6, md: 4 }}>
              <DirectoryCard
                to={manufacturerPath(manufacturer.dirName)}
                title={manufacturer.fullName}
                icon={<ManufacturerLogo manufacturer={manufacturer} size={44} />}
                subtitle={
                  <>
                    {alias && <div>Also known as {alias}</div>}
                    {plural(profileCount, "profile")}
                  </>
                }
                trailing={
                  <Stack
                    direction="row"
                    sx={{
                      color: "text.secondary",
                      gap: 0.5,
                      alignItems: "center",
                      justifyContent: "flex-end",
                    }}
                  >
                    {deviceTypes.slice(0, 3).map((deviceType) => {
                      const Icon = getDeviceTypeIcon(deviceType);
                      const label = humanizeIdentifier(deviceType);
                      return Icon ? (
                        <Tooltip key={deviceType} title={label}>
                          <Icon fontSize="small" titleAccess={label} />
                        </Tooltip>
                      ) : null;
                    })}
                    {deviceTypes.length > 3 && (
                      <Tooltip title={deviceTypes.slice(3).map(humanizeIdentifier).join(", ")}>
                        <Typography component="span" variant="caption">
                          +{deviceTypes.length - 3}
                        </Typography>
                      </Tooltip>
                    )}
                  </Stack>
                }
              />
            </Grid>
          ))}
        </Grid>
      )}
    </>
  );
};
