import { Box, Stack, Typography } from "@mui/material";

import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import { periodLabel } from "../../shared/charts/TimeSeriesChart";
import { ReportHeader } from "../../shared/directory/ReportHeader";
import { ResourceLink } from "../../shared/ResourceLink";

import { monthRange, type Period } from "./history";
import { gridSx, HistoryChart } from "./HistoryChart";
import { PeriodSelect } from "./HistoryControls";

type Range = { today: Date; period: Period };

const Growth = (range: Range) => (
  <>
    <HistoryChart
      {...range}
      title="Available profiles"
      metrics={[["library_profiles", "Profiles"]]}
      note="Includes profiles without usage reports. Counts before May 3, 2024 are estimates based on library folders."
    />
    <HistoryChart
      {...range}
      title="Manufacturers"
      metrics={[["library_manufacturers", "Manufacturers"]]}
      note="Each manufacturer in the library counts once. Early catalog totals are reconstructed from Git history."
    />
    <HistoryChart
      {...range}
      wide
      title="Marketplace installations"
      metrics={[["marketplace_installs", "Installations"]]}
      note="Home Assistant Analytics counts installations reporting Powercalc since October 26, 2022. Powercalc opt-ins are a separate sample."
    />
  </>
);

const Activity = (range: Range) => (
  <>
    <HistoryChart
      {...range}
      wide
      title="Pull requests"
      kind="sum"
      metrics={[
        ["github_prs_opened", "Opened"],
        ["github_prs_merged", "Merged"],
      ]}
      note="A pull request can be opened and merged in different months. Both series include automated contributions."
    />
    <HistoryChart
      {...range}
      title="GitHub stars"
      metrics={[["github_stars", "Stars"]]}
      note="Estimates through December 16, 2026 use stars still present on January 1, 2027. Earlier removals are missing."
    />
    <HistoryChart
      {...range}
      title="Contributors"
      metrics={[["contributors", "GitHub accounts"]]}
      note="Estimates through December 2026 use the first commits of accounts listed on January 1, 2027. Account changes can affect this history."
    />
    <HistoryChart
      {...range}
      title="Releases"
      kind="sum"
      metrics={[
        ["github_releases", "Stable"],
        ["github_prereleases", "Pre-releases"],
      ]}
      note="Published releases, grouped by publication month."
    />
    <HistoryChart
      {...range}
      title="Commits"
      kind="sum"
      metrics={[["github_commits", "Commits"]]}
      note="Default branch commits by committer date, including merges and generated commits."
    />
    <HistoryChart
      {...range}
      title="New forks"
      wide
      kind="sum"
      metrics={[["github_forks_created", "Public forks"]]}
      note="Based on creation dates of surviving public forks."
    />
  </>
);

export const ProjectHistory = ({
  today,
  activity = false,
}: {
  today: Date;
  activity?: boolean;
}) => {
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const { years, value, period } = monthRange(today, searchParams.get("period"));
  const title = activity ? "GitHub activity" : "Project growth";
  const summary = activity
    ? "Follow development of the Powercalc integration on GitHub."
    : "Explore how the profile library and the number of Powercalc installations have grown.";
  return (
    <>
      <ReportHeader
        section="statistics"
        title={title}
        summary={summary}
        actions={
          <PeriodSelect
            years={years}
            value={value}
            onChange={(period) => updateSearchParams({ period })}
          />
        }
      />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {periodLabel(period.dates[0], "month")} – {periodLabel(period.dates.at(-1)!, "month")} UTC ·
        Lines show monthly closing counts. Changes are measured from the month before the selected
        period. Bars count events. Gaps indicate missing data.
      </Typography>
      <Box sx={gridSx}>
        {activity ? (
          <Activity today={today} period={period} />
        ) : (
          <Growth today={today} period={period} />
        )}
      </Box>
      <Stack direction="row" sx={{ gap: 2, mt: 2, flexWrap: "wrap" }}>
        <ResourceLink
          to={
            (activity ? "/statistics/growth" : "/statistics/activity") +
            (value === "recent" ? "" : "?period=" + value)
          }
        >
          {activity ? "Project growth" : "GitHub activity"}
        </ResourceLink>
        <ResourceLink to={"/statistics/contributions?period=" + value}>
          Profile contributions
        </ResourceLink>
        <ResourceLink to={"/statistics/coverage?period=" + value}>Library coverage</ResourceLink>
      </Stack>
    </>
  );
};
