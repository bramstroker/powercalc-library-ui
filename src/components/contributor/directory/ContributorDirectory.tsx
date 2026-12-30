import {
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import type { RefObject } from "react";

import { visuallyHiddenSx } from "../../../utils/accessibility";
import { CONTRIBUTOR_TIERS } from "../../../utils/contributorTier";
import { numberFormat } from "../../../utils/formatters";
import { plural } from "../../../utils/plural";
import { DirectoryEmpty } from "../../shared/directory/DirectoryEmpty";
import { directorySortOptions, DirectoryToolbar } from "../../shared/directory/DirectoryToolbar";
import { PendingResults } from "../../shared/PendingResults";

import { ContributorCard } from "./ContributorCards";
import type { ContributorSort, ContributorsViewModel } from "./useContributorsViewModel";
import { RECENT_ACTIVITY_DAYS } from "./useContributorsViewModel";

type ContributorDirectoryProps = Pick<
  ContributorsViewModel,
  | "activeOnly"
  | "resetFilters"
  | "clearActiveFilter"
  | "loadMore"
  | "search"
  | "setSearch"
  | "setSort"
  | "setTier"
  | "sort"
  | "tier"
  | "totalMatches"
  | "visibleContributors"
  | "visibleCount"
> & { directoryRef: RefObject<HTMLDivElement | null> };

const tierLabel = (tier: string) => {
  if (tier === "all") return "All tiers";
  return tier === CONTRIBUTOR_TIERS[0].tier ? tier : tier + " and up";
};

export const ContributorDirectory = ({
  activeOnly,
  resetFilters,
  clearActiveFilter,
  directoryRef,
  loadMore,
  search,
  setSearch,
  setSort,
  setTier,
  sort,
  tier,
  totalMatches,
  visibleContributors,
  visibleCount,
}: ContributorDirectoryProps) => (
  <Box
    ref={directoryRef}
    tabIndex={-1}
    component="section"
    aria-labelledby="all-contributors-heading"
    sx={{ scrollMarginTop: 80 }}
  >
    <Typography id="all-contributors-heading" component="h2" sx={visuallyHiddenSx}>
      All contributors
    </Typography>
    <DirectoryToolbar<ContributorSort>
      searchLabel="Search contributors"
      search={search}
      onSearch={setSearch}
      sort={sort}
      options={[...directorySortOptions, { value: "recent", label: "Recently active" }]}
      onSort={setSort}
      filter={
        <FormControl size="small" fullWidth>
          <InputLabel id="contributor-tier-label">Tier</InputLabel>
          <Select
            labelId="contributor-tier-label"
            value={tier ?? "all"}
            renderValue={tierLabel}
            label="Tier"
            onChange={(event) => setTier(event.target.value === "all" ? null : event.target.value)}
          >
            <MenuItem value="all">All tiers</MenuItem>
            {CONTRIBUTOR_TIERS.map((definition) => (
              <MenuItem key={definition.tier} value={definition.tier}>
                {tierLabel(definition.tier)}
                <Typography
                  component="span"
                  variant="body2"
                  color="text.secondary"
                  sx={{ ml: 1.5 }}
                >
                  {definition.min}+ profiles
                </Typography>
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      }
      status={
        (search || activeOnly || tier) && (
          <>
            <span>{plural(totalMatches, "contributor")}</span>
            {activeOnly && (
              <Chip
                size="small"
                color="primary"
                variant="outlined"
                label={`Active in the last ${RECENT_ACTIVITY_DAYS} days`}
                onClick={clearActiveFilter}
                onDelete={clearActiveFilter}
              />
            )}
          </>
        )
      }
    />
    <PendingResults filters="q sort tier active show" />
    {totalMatches === 0 ? (
      <DirectoryEmpty
        title="No contributors found"
        description={
          search
            ? `No contributors match "${search}" with these filters.`
            : "Try another tier or clear the activity filter."
        }
        onReset={resetFilters}
      />
    ) : (
      <>
        <Grid container spacing={2} data-testid="contributor-directory">
          {visibleContributors.map((summary) => (
            <Grid key={summary.author.githubUsername} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
              <ContributorCard summary={summary} />
            </Grid>
          ))}
        </Grid>

        {visibleCount < totalMatches && (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
            <Button variant="outlined" sx={{ textTransform: "none" }} onClick={loadMore}>
              Load more ({numberFormat.format(totalMatches - visibleCount)} to go)
            </Button>
          </Box>
        )}
      </>
    )}
  </Box>
);
