import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import LibraryBooksOutlinedIcon from "@mui/icons-material/LibraryBooksOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import {
  Box,
  Button,
  Link,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";

import { useLibrary } from "../../../context/LibraryContext";
import { useUrlSearchParams } from "../../../hooks/useUrlSearchParams";
import { authorPath } from "../../../utils/urlSlugs.mjs";
import { GithubAvatar } from "../../contributor/GithubAvatar";
import { periodLabel, TimeSeriesChart } from "../../shared/charts/TimeSeriesChart";
import { ReportHeader } from "../../shared/directory/ReportHeader";
import { MetricCard } from "../../shared/MetricCard";
import { RankingTable } from "../../shared/RankingTable";
import { ReportPanel } from "../../shared/ReportPanel";
import { ResourceLink } from "../../shared/ResourceLink";

import { contributionSeries, credits } from "./contributions";
import { monthRange } from "./history";
import { HistoryChart } from "./HistoryChart";
import { PeriodSelect, ResultsSelect } from "./HistoryControls";

const dayLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export const ProfileContributions = ({ today }: { today: Date }) => {
  const { powerProfiles } = useLibrary();
  const { pathname } = useLocation();
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const [limit, setLimit] = useState(10);
  const legacy = !pathname.replace(/\/$/, "").endsWith("/contributions");
  const period = searchParams.get("period") ?? (legacy ? "all" : "recent");
  const group = searchParams.get("group") === "month" ? "month" : "week";
  const data = contributionSeries(powerProfiles, today, period, group);
  const keys = [...data.buckets.keys()];
  const selected = searchParams.get("bucket") ?? "";
  const active = data.buckets.has(selected) ? selected : "";
  const entries = data.buckets.get(active) ?? data.entries;
  const { shared, uncredited, authors } = credits(entries);
  const labels = keys.map((key) =>
    group === "week" ? dayLabel.format(new Date(key)) : periodLabel(key, "month"),
  );
  const select = (key: string) =>
    updateSearchParams({ bucket: key && key !== active ? key : null });
  const range = monthRange(today, period === "90d" ? "recent" : period);
  return (
    <>
      <ReportHeader
        section="statistics"
        title="Profile contributions"
        summary="Explore who contributed profiles and when those profiles first appeared in the current library."
        actions={
          <PeriodSelect
            years={data.years}
            value={data.value}
            includeDays
            onChange={(period) => updateSearchParams({ period, bucket: null })}
          />
        }
      />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3,minmax(0,1fr))",
          gap: { xs: 0.75, sm: 2 },
          mb: 2,
          "& > * > span": { p: { xs: 1, sm: 2 } },
        }}
      >
        <MetricCard
          icon={<LibraryBooksOutlinedIcon />}
          value={entries.length}
          label="New profiles"
        />
        <MetricCard icon={<PeopleAltOutlinedIcon />} value={authors.length} label="Authors" />
        <MetricCard icon={<GroupsOutlinedIcon />} value={shared} label="Co-authored" />
      </Box>
      <ReportPanel
        title="Profiles added"
        actions={
          <ToggleButtonGroup
            size="small"
            exclusive
            aria-label="Grouping"
            value={group}
            onChange={(_, group) => {
              if (group) updateSearchParams({ group, bucket: null });
            }}
          >
            <ToggleButton value="week">Week</ToggleButton>
            <ToggleButton value="month">Month</ToggleButton>
          </ToggleButtonGroup>
        }
      >
        <Typography variant="body2" color="text.secondary">
          {data.from} – {data.to} UTC · {data.entries.length} profiles
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Select a bar or choose a {group} to filter the totals and ranking. Weeks start on Monday.
          Only dates inside the period count.
        </Typography>
        <TimeSeriesChart
          title="Profiles added"
          axis={labels}
          labels={keys}
          lines={[
            { label: "New profiles", data: [...data.buckets.values()].map((ps) => ps.length) },
          ]}
          bars
          onSelect={(index) => select(keys[index])}
          selectedIndex={keys.indexOf(active)}
        />
        <Stack direction="row" sx={{ mt: 1, gap: 1, flexWrap: "wrap", alignItems: "center" }}>
          <TextField
            select
            size="small"
            label={group === "week" ? "Week starting" : "Month"}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            value={active}
            onChange={(e) => select(e.target.value)}
            sx={{ minWidth: 190 }}
          >
            <option value="">Entire period</option>
            {keys.map((key, i) => (
              <option key={key} value={key}>
                {labels[i]} ({data.buckets.get(key)?.length})
              </option>
            ))}
          </TextField>
          {active && <Button onClick={() => select("")}>Clear selection</Button>}
        </Stack>
      </ReportPanel>
      <Stack
        direction="row"
        sx={{
          my: 2,
          gap: 1,
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <Typography component="h2" variant="h6">
          Top contributors
          {active
            ? " · " + (group === "week" ? "Week of " : "") + labels[keys.indexOf(active)]
            : ""}
        </Typography>
        <ResultsSelect limit={limit} setLimit={setLimit} />
      </Stack>
      <Typography color="text.secondary" variant="body2" sx={{ mb: 1 }}>
        Each profile counts once in the chart. Each credited author gets one credit, so shares can
        exceed 100% in total. Deleted profiles are excluded. Updates to credits can change earlier
        rankings.
        {uncredited > 0
          ? " Profiles without a GitHub credit in this selection · " + uncredited
          : ""}
      </Typography>
      {authors.length ? (
        <RankingTable
          title="Top contributors"
          nameLabel="Contributor"
          countLabel="Profiles"
          shareLabel="Share of selection"
          rows={authors.slice(0, limit || undefined).map(({ name, count }) => ({
            id: name,
            count,
            share: ((100 * count) / entries.length).toFixed(1) + "%",
            name: (
              <Stack direction="row" sx={{ gap: 1, alignItems: "center" }}>
                <GithubAvatar username={name} aria-hidden="true" sx={{ height: 24, width: 24 }} />
                <Link component={RouterLink} to={authorPath(name)}>
                  {name}
                </Link>
              </Stack>
            ),
          }))}
        />
      ) : (
        <Typography role="status">No profile authors in this selection.</Typography>
      )}
      <Box sx={{ mt: 3 }}>
        <HistoryChart
          today={today}
          period={range.period}
          title="All credited profile authors"
          metrics={[["library_authors", "Credited accounts"]]}
          note={
            "Library-wide month-end counts since August 2026, independent of the selected bar. " +
            (period === "90d"
              ? "This chart covers the last 12 complete months."
              : "Historical credits can change as profiles are updated.")
          }
        />
      </Box>
      <Stack direction="row" sx={{ mt: 2, gap: 2, flexWrap: "wrap" }}>
        <ResourceLink to="/contributors">Contributors</ResourceLink>
        <ResourceLink to="/whats-new">What's new</ResourceLink>
        <ResourceLink to="/contribute">Contribute a profile</ResourceLink>
        <ResourceLink to={"/statistics/growth?period=" + range.value}>Project growth</ResourceLink>
      </Stack>
    </>
  );
};
