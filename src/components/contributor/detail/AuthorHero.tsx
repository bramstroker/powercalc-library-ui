import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import GitHubIcon from "@mui/icons-material/GitHub";
import { Box, Button, Chip, Link, Stack } from "@mui/material";
import { Link as RouterLink } from "react-router";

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
  <Box sx={{ borderBottom: 1, borderColor: "divider", pb: 2 }}>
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
      actions={
        <>
          {contributionCount > 1 && (
            <Link
              href="#contributor-activity"
              variant="body2"
              underline="hover"
              sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
            >
              Activity &amp; impact <ArrowDownwardIcon sx={{ fontSize: 16 }} />
            </Link>
          )}
          <Button
            variant="outlined"
            size="small"
            component={RouterLink}
            to={`/?author=${encodeURIComponent(githubUsername)}`}
            sx={{ textTransform: "none", minHeight: 36 }}
          >
            Open in library
          </Button>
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
            <Chip
              size="small"
              variant="outlined"
              label={`#${authorRank.rank} of ${plural(authorRank.total, "contributor")}`}
            />
          )}
        </Stack>
      )}
    </Stack>
  </Box>
);
