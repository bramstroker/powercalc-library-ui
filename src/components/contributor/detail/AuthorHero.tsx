import GitHubIcon from "@mui/icons-material/GitHub";
import { Box, Chip, Link, Stack, Tooltip } from "@mui/material";

import { numberFormat } from "../../../utils/formatters";
import { plural } from "../../../utils/plural";
import { DirectoryHeader } from "../../shared/directory/DirectoryHeader";
import { ContributorCounts } from "../ContributorCounts";
import { ContributorTierChip } from "../ContributorTierBadge";
import { GithubAvatar } from "../GithubAvatar";

export type AuthorHeroProps = {
  achievements: string[];
  authorName: string;
  authorRank: { rank: number; total: number } | null;
  contributionCount: number;
  contributorSince: number | null;
  deviceTypeCount: number;
  githubUsername: string;
  hasContributorTier: boolean;
  manufacturerCount: number;
};

export const AuthorHero = ({
  achievements,
  authorName,
  authorRank,
  contributionCount,
  contributorSince,
  deviceTypeCount,
  githubUsername,
  hasContributorTier,
  manufacturerCount,
}: AuthorHeroProps) => (
  <Box>
    <DirectoryHeader
      title={authorName}
      icon={
        <GithubAvatar
          username={githubUsername}
          name={authorName}
          resolution={192}
          sx={{ width: { xs: 56, md: 76 }, height: { xs: 56, md: 76 } }}
        />
      }
      summary={
        <>
          <Link
            href={`https://github.com/${githubUsername}`}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              verticalAlign: "bottom",
              maxWidth: "100%",
            }}
          >
            <GitHubIcon sx={{ fontSize: 16 }} />
            <span>@{githubUsername}</span>
          </Link>
          {contributorSince && ` · Since ${contributorSince}`}
        </>
      }
    />
    <Stack
      direction="row"
      sx={{ flexWrap: "wrap", gap: 1.25, alignItems: "center", justifyContent: "space-between" }}
    >
      <ContributorCounts
        profiles={contributionCount}
        manufacturers={manufacturerCount}
        deviceTypes={deviceTypeCount}
        profilesHref={contributionCount > 1 ? "#contributed-profiles" : undefined}
      />
      {hasContributorTier && (
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }}>
          <ContributorTierChip profileCount={contributionCount} />
          {achievements.map((achievement) => (
            <Chip key={achievement} size="small" variant="outlined" label={achievement} />
          ))}
          {authorRank && (
            <Tooltip
              describeChild
              title={`Ranked #${authorRank.rank} of ${plural(authorRank.total, "contributor")} by profile count`}
              arrow
            >
              <Chip
                size="small"
                variant="outlined"
                label={`#${authorRank.rank} of ${numberFormat.format(authorRank.total)}`}
              />
            </Tooltip>
          )}
        </Stack>
      )}
    </Stack>
  </Box>
);
