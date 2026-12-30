import { Box, Button } from "@mui/material";
import { Link as RouterLink, useLocation } from "react-router";

import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import type { ProfileSummary } from "../../../types/PowerProfile";
import { createProfileMatcher } from "../../../utils/libraryFiltering";
import { plural } from "../../../utils/plural";
import {
  DEFAULT_PROFILE_SORT,
  parseProfileSort,
  PROFILE_SORT_OPTIONS,
  sortProfiles,
} from "../../../utils/profileSort";
import { ProfileCardGrid } from "../../library/cards/ProfileCardGrid";
import { DirectoryEmpty } from "../../shared/directory/DirectoryEmpty";
import { DirectoryToolbar } from "../../shared/directory/DirectoryToolbar";
import { PendingResults } from "../../shared/PendingResults";
import { SectionHeader } from "../../shared/SectionHeader";

export const AuthorProfiles = ({
  profiles,
  githubUsername,
}: {
  profiles: ProfileSummary[];
  githubUsername: string;
}) => {
  const { pathname, search: query } = useLocation();
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const search = searchParams.get("q") ?? "";
  const sort = parseProfileSort(searchParams.get("sort"));
  const matches = search.trim() ? profiles.filter(createProfileMatcher(search)) : profiles;
  const visible = sortProfiles(matches, sort);

  return (
    <Box
      component="section"
      id="contributed-profiles"
      aria-labelledby="profiles-heading"
      sx={{ scrollMarginTop: 88 }}
    >
      <SectionHeader
        id="profiles-heading"
        title={profiles.length === 1 ? "Profile" : "Profiles"}
        actions={
          <Button
            variant="outlined"
            size="small"
            component={RouterLink}
            to={`/?author=${encodeURIComponent(githubUsername)}`}
            sx={{ textTransform: "none", minHeight: 36 }}
          >
            Open in library
          </Button>
        }
      />
      {(profiles.length > 1 || search) && (
        <DirectoryToolbar
          searchLabel="Search profiles"
          compact
          search={search}
          onSearch={(q) => updateSearchParams({ q: q || null })}
          sort={sort}
          options={PROFILE_SORT_OPTIONS}
          onSort={(value) =>
            updateSearchParams({ sort: value === DEFAULT_PROFILE_SORT ? null : value })
          }
          status={search.trim() && plural(visible.length, "matching profile")}
        />
      )}
      <PendingResults filters="q sort" />
      {visible.length ? (
        <ProfileCardGrid
          data-testid="author-profile-list"
          profiles={visible}
          resultsPath={pathname + query}
          showListedManufacturer
        />
      ) : (
        <DirectoryEmpty
          title="No profiles found"
          description="Try another manufacturer or model."
          onReset={() => updateSearchParams({ q: null })}
        />
      )}
    </Box>
  );
};
