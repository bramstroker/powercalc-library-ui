import type { SelectChangeEvent } from "@mui/material";
import { Typography, Box, Link, FormControl, InputLabel, Select, MenuItem } from "@mui/material";
import { useMemo } from "react";
import { Link as RouterLink } from "react-router";

import { useLibrary } from "../../../context/LibraryContext";
import { plural } from "../../../utils/plural";
import { humanizeIdentifier } from "../../../utils/profilePresentation";
import { authorPath, manufacturerPath } from "../../../utils/urlSlugs.mjs";
import { GithubAvatar } from "../../contributor/GithubAvatar";
import { ManufacturerLogo } from "../../manufacturer/logo/ManufacturerLogo";
import { DirectoryHeader } from "../../shared/directory/DirectoryHeader";
import { PageBreadcrumbs } from "../../shared/PageBreadcrumbs";
import { RankingTable } from "../../shared/RankingTable";

type StatItem = {
  name: string;
  count: number;
};

/**
 * Aggregation keys manufacturers by full name, but the logo and the manufacturer page are both
 * keyed by directory name, so the row has to look the manufacturer back up.
 */
const ManufacturerCell = ({ fullName }: { fullName: string }) => {
  const { manufacturers } = useLibrary();
  const manufacturer = useMemo(
    () => Object.values(manufacturers).find((entry) => entry.fullName === fullName),
    [manufacturers, fullName],
  );

  if (!manufacturer) {
    return (
      <Link
        component={RouterLink}
        to={`/?manufacturer=${encodeURIComponent(fullName)}`}
        prefetch="intent"
      >
        {fullName}
      </Link>
    );
  }

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <ManufacturerLogo manufacturer={manufacturer} size={24} />
      <Link component={RouterLink} to={manufacturerPath(manufacturer.dirName)} prefetch="intent">
        {fullName}
      </Link>
    </Box>
  );
};

type StatisticsDisplayProps = {
  title: string;
  note?: string;
  breadcrumbLabel: string;
  items: StatItem[];
  totalItems: number;
  nameColumnLabel: string;
  filterQueryParam: string;
  onResultsCountChange: (count: number) => void;
  aggregationsCount: number;
  resultsCount: number;
};

export const StatisticsDisplay = ({
  title,
  note,
  breadcrumbLabel,
  items,
  totalItems,
  nameColumnLabel,
  filterQueryParam,
  onResultsCountChange,
  aggregationsCount,
  resultsCount,
}: StatisticsDisplayProps) => {
  const handleCountChange = (event: SelectChangeEvent<number>) => {
    onResultsCountChange(Number(event.target.value));
  };

  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "Statistics", to: "/statistics" },
          { label: breadcrumbLabel },
        ]}
      />
      <DirectoryHeader
        title={title}
        summary={
          <>
            <span>
              {plural(aggregationsCount, nameColumnLabel.toLowerCase())} ·{" "}
              {plural(totalItems, "profile")} in the library
            </span>
            {note && (
              <Typography component="span" variant="body2" sx={{ display: "block", mt: 0.5 }}>
                {note}
              </Typography>
            )}
          </>
        }
        actions={
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel id="results-count-label">Show</InputLabel>
            <Select
              labelId="results-count-label"
              value={resultsCount}
              label="Show"
              onChange={handleCountChange}
            >
              {Array.from({ length: 10 }, (_, i) => (i + 1) * 10)
                .filter((value) => value === 10 || value < aggregationsCount + 10)
                .map((value) => (
                  <MenuItem key={value} value={value}>
                    {value} results
                  </MenuItem>
                ))}
            </Select>
          </FormControl>
        }
      />

      <RankingTable
        title={title}
        nameLabel={nameColumnLabel}
        countLabel="Profiles"
        shareLabel="Share of library"
        rows={items.map((item) => ({
          id: item.name,
          name:
            filterQueryParam === "author" ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <GithubAvatar
                  aria-hidden="true"
                  username={item.name}
                  sx={{ width: 24, height: 24 }}
                />
                <Link component={RouterLink} to={authorPath(item.name)} prefetch="intent">
                  {item.name}
                </Link>
              </Box>
            ) : filterQueryParam === "manufacturer" ? (
              <ManufacturerCell fullName={item.name} />
            ) : (
              <Link
                component={RouterLink}
                to={`/?${encodeURIComponent(filterQueryParam)}=${encodeURIComponent(item.name)}`}
                prefetch="intent"
              >
                {filterQueryParam === "deviceType" ? humanizeIdentifier(item.name) : item.name}
              </Link>
            ),
          count: item.count,
          share: totalItems > 0 ? `${((item.count / totalItems) * 100).toFixed(1)}%` : "0%",
        }))}
      />
    </>
  );
};
