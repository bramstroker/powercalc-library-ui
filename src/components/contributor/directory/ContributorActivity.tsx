import { Box, Link, Paper, Typography } from "@mui/material";
import Grid from "@mui/material/Grid";
import { Link as RouterLink } from "react-router";

import { SectionHeader } from "../../shared/SectionHeader";

import { RecentContributorCard } from "./ContributorCards";
import { ContributorMetrics } from "./ContributorMetrics";
import type { RecentContributor } from "./useContributorsViewModel";
import { RECENT_ACTIVITY_DAYS } from "./useContributorsViewModel";

const RECENT_CONTRIBUTOR_COUNT = 6;

export const ContributorActivity = ({
  recentProfileCount,
  recentContributorCount,
  recentContributors,
  onShowActiveContributors,
}: {
  recentProfileCount: number;
  recentContributorCount: number;
  recentContributors: RecentContributor[];
  onShowActiveContributors: () => void;
}) => (
  <Box
    component="section"
    id="recent-activity"
    aria-labelledby="recent-activity-heading"
    sx={{ mt: 5, scrollMarginTop: 80 }}
  >
    <SectionHeader
      id="recent-activity-heading"
      title="Recent activity"
      description={`New profiles and active contributors during the last ${RECENT_ACTIVITY_DAYS} days.`}
      actions={
        <>
          <Link variant="body2" component={RouterLink} to="/whats-new">
            View library changes
          </Link>
          <Link variant="body2" component={RouterLink} to="/statistics/top-contributors">
            View top contributors
          </Link>
          <Link
            variant="body2"
            component={RouterLink}
            to="/statistics/weekly-contributions"
            prefetch="intent"
          >
            View weekly contribution trends
          </Link>
        </>
      }
    />
    <Box sx={{ mb: 2 }}>
      <ContributorMetrics
        recentProfileCount={recentProfileCount}
        recentContributorCount={recentContributorCount}
        onShowActiveContributors={onShowActiveContributors}
      />
    </Box>
    {recentContributors.length > 0 ? (
      <Grid container spacing={2} data-testid="recent-contributor-list">
        {recentContributors.slice(0, RECENT_CONTRIBUTOR_COUNT).map((summary) => (
          <Grid key={summary.author.githubUsername} size={{ xs: 12, sm: 6, md: 4 }}>
            <RecentContributorCard summary={summary} />
          </Grid>
        ))}
      </Grid>
    ) : (
      <Paper variant="outlined" sx={{ p: 3, textAlign: "center" }}>
        <Typography color="text.secondary">
          No new profiles were recorded during this period.
        </Typography>
      </Paper>
    )}
  </Box>
);
