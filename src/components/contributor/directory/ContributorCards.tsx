import { Box, Chip, Stack, Typography } from "@mui/material";

import type { ContributorSummary } from "../../../types/PowerProfile";
import { formatDateUtc } from "../../../utils/dateFormat";
import { plural } from "../../../utils/plural";
import { authorPath } from "../../../utils/urlSlugs.mjs";
import { DirectoryCard } from "../../shared/directory/DirectoryCard";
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
}) => (
  <DirectoryCard
    to={authorPath(summary.author.githubUsername)}
    heading="h3"
    title={contributorDisplayName(summary)}
    subtitle={`@${summary.author.githubUsername}`}
    icon={
      <ContributorTierAvatar profileCount={summary.profileCount} size={18}>
        <GithubAvatar
          username={summary.author.githubUsername}
          name={contributorDisplayName(summary)}
          sx={{ width: 44, height: 44 }}
        />
      </ContributorTierAvatar>
    }
  >
    {recent == null ? (
      <>
        <Stack direction="row" sx={{ gap: 0.75, mt: 1.75, flexWrap: "wrap" }}>
          <Chip size="small" label={plural(summary.profileCount, "profile")} />
          <Chip size="small" label={plural(summary.manufacturerCount, "manufacturer")} />
          <Chip size="small" label={plural(summary.deviceTypes.length, "device type")} />
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5 }}>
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

export const RecentContributorCard = ({ summary }: { summary: RecentContributor }) => (
  <ContributorCard summary={summary} recent={summary.recentProfileCount} />
);
