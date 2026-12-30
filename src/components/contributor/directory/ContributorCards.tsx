import { Box, Typography } from "@mui/material";

import type { ContributorSummary } from "../../../types/PowerProfile";
import { formatDateUtc } from "../../../utils/dateFormat";
import { plural } from "../../../utils/plural";
import { authorPath } from "../../../utils/urlSlugs.mjs";
import { DirectoryCard } from "../../shared/directory/DirectoryCard";
import { ContributorCounts } from "../ContributorCounts";
import { ContributorTierAvatar } from "../ContributorTierBadge";
import { GithubAvatar } from "../GithubAvatar";

import type { RecentContributor } from "./useContributorsViewModel";
import { contributorDisplayName, RECENT_ACTIVITY_DAYS } from "./useContributorsViewModel";

const contributionDate = (date: Date) =>
  formatDateUtc(date, { year: "numeric", month: "short", day: "numeric" });

export const ContributorCard = ({
  summary,
  recent,
}: {
  summary: ContributorSummary;
  recent?: number;
}) => {
  const displayName = contributorDisplayName(summary);
  return (
    <DirectoryCard
      to={authorPath(summary.author.githubUsername)}
      heading="h3"
      title={displayName}
      subtitle={
        displayName.toLowerCase() !== summary.author.githubUsername.toLowerCase()
          ? `@${summary.author.githubUsername}`
          : null
      }
      icon={
        <ContributorTierAvatar profileCount={summary.profileCount} size={18}>
          <GithubAvatar
            username={summary.author.githubUsername}
            name={displayName}
            sx={{ width: 44, height: 44 }}
          />
        </ContributorTierAvatar>
      }
    >
      {recent == null ? (
        <>
          <Box sx={{ mt: 1.5 }}>
            <ContributorCounts
              profiles={summary.profileCount}
              manufacturers={summary.manufacturerCount}
              deviceTypes={summary.deviceTypes.length}
            />
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75 }}>
            {summary.latestContributionAt
              ? `Last contribution ${contributionDate(summary.latestContributionAt)}`
              : "Contribution date unavailable"}
          </Typography>
        </>
      ) : (
        summary.latestProfile && (
          <Box sx={{ mt: 1.5, overflowWrap: "anywhere" }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {summary.latestProfile.manufacturer.fullName} {summary.latestProfile.modelId}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {summary.latestContributionAt && contributionDate(summary.latestContributionAt)}
              {` · ${plural(recent, "profile")} in the last ${RECENT_ACTIVITY_DAYS} days`}
            </Typography>
          </Box>
        )
      )}
    </DirectoryCard>
  );
};

export const RecentContributorCard = ({ summary }: { summary: RecentContributor }) => (
  <ContributorCard summary={summary} recent={summary.recentProfileCount} />
);
