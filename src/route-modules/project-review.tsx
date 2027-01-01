import { Box, Stack, Typography } from "@mui/material";
import type { MetaFunction } from "react-router";

import { AnalyticsInsights } from "../components/analytics/AnalyticsInsights";
import { trendEvents } from "../components/analytics/time-series/trends";
import { ReportHeader } from "../components/shared/directory/ReportHeader";
import { ResourceLink } from "../components/shared/ResourceLink";
import { monthRange, recentRange, seriesValues } from "../components/statistics/history/history";
import { HistoryChart, gridSx, useHistory } from "../components/statistics/history/HistoryChart";
import { ReleaseComparison } from "../components/statistics/history/ReleaseComparison";
import { useHydrated } from "../hooks/useHydratedSearchParams";
import { analyticsDates } from "../queries/analyticsDates";
import { createPageMeta } from "../seo/meta";

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/statistics/review-34008375ce2a4689",
    title: "Maintainer overview",
    description: "Compare Powercalc releases, reporting trends and issue activity.",
    noIndex: true,
  });

const Review = () => {
  const { today } = analyticsDates();
  const days = recentRange(today, "day", 90);
  const weeks = recentRange(today, "week", 12);
  const [closed, merged] = useHistory(
    ["github_prs_closed", "github_prs_merged"],
    "week",
    today,
    new Date(weeks.previous),
  );
  const [closures, merges] = [closed, merged].map((q) => seriesValues(q.data ?? [], weeks, "sum"));
  const complete =
    closures.reported === weeks.dates.length && merges.reported === weeks.dates.length;
  const outcomes =
    complete && closures.value != null && merges.value != null && closures.value >= merges.value
      ? merges.value +
        " merged and " +
        (closures.value - merges.value) +
        " closed without merging in these 12 weeks."
      : "Closed pull requests include merges.";
  return (
    <>
      <ReleaseComparison today={today} />
      <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>
        Reporting trends
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Last 90 complete UTC days. Installations qualify on their second reporting day. Recent
        totals can still change, and gaps indicate missing readings.
      </Typography>
      <Box sx={gridSx}>
        <HistoryChart
          today={today}
          period={days}
          metrics={[["marketplace_installs", "Installations"]]}
          title="Marketplace installations"
          wide
          note="Home Assistant Analytics has a separate reporting population. A change in opt-ins alone does not measure Marketplace growth."
        />
        <HistoryChart
          today={today}
          period={days}
          metrics={[["optin_date", "First reports"]]}
          title="New opt-ins"
          event={trendEvents.optin_date}
          kind="sum"
        />
        <HistoryChart
          today={today}
          period={days}
          metrics={[["install_date", "Reported installations"]]}
          title="New installations"
          event={trendEvents.install_date}
          kind="sum"
        />
      </Box>
      <Typography component="h2" variant="h5" sx={{ fontWeight: 700, mt: 3, mb: 1 }}>
        Current opt-in sample
      </Typography>
      <AnalyticsInsights />
      <Stack direction="row" sx={{ gap: 2, flexWrap: "wrap", mb: 3 }}>
        <ResourceLink to="/analytics/profiles?view=missing">Missing profiles</ResourceLink>
        <ResourceLink to="/analytics/discovery">Discovery</ResourceLink>
        <ResourceLink to="/analytics/sensor-health">Sensor health</ResourceLink>
      </Stack>
      <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>
        Maintenance activity
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Last 12 full weeks starting Monday. GitHub counts include automation. Reopening an item can
        change its closure date.
      </Typography>
      <Box sx={gridSx}>
        <HistoryChart
          today={today}
          period={weeks}
          title="Issues"
          metrics={[
            ["github_issues_opened", "Opened"],
            ["github_issues_closed", "Closed"],
          ]}
          kind="sum"
        />
        <HistoryChart
          today={today}
          period={weeks}
          title="Pull requests"
          metrics={[
            ["github_prs_opened", "Opened"],
            ["github_prs_closed", "Closed"],
          ]}
          kind="sum"
          note={outcomes}
        />
        <HistoryChart
          today={today}
          period={monthRange(today, null).period}
          title="One-time donations"
          metrics={[["supporter_donations", "Donations"]]}
          kind="sum"
          wide
          note="Last 12 full months by payment date. Refunds are excluded and can change previous months."
        />
      </Box>
    </>
  );
};

const ProjectReview = () => {
  const ready = useHydrated();
  return (
    <>
      <ReportHeader
        section="statistics"
        title="Maintainer overview"
        summary="Release uptake, reporting changes and project activity from public aggregate data."
      />
      {ready && <Review />}
    </>
  );
};

export default ProjectReview;
