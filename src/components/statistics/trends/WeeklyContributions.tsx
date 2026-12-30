import { Typography } from "@mui/material";
import { useMemo } from "react";

import { useLibrary } from "../../../context/LibraryContext";
import { Grouping, TimeSeriesChart } from "../../shared/charts/TimeSeriesChart";
import { DirectoryHeader } from "../../shared/directory/DirectoryHeader";
import { PageBreadcrumbs } from "../../shared/PageBreadcrumbs";

type WeekData = {
  date: string;
  count: number;
};

export const WeeklyContributions = () => {
  const { powerProfiles } = useLibrary();

  // Derived during render rather than in an effect, so the prerendered document carries the chart
  // data instead of the "no data" branch below.
  const weeklyData = useMemo<WeekData[]>(() => {
    const weekCounts: Record<string, number> = {};

    powerProfiles.forEach((profile) => {
      // ISO weeks start on Monday. Use UTC for both the boundary and the date key.
      const weekStart = new Date(profile.createdAt);
      weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
      const weekKey = weekStart.toISOString().split("T")[0];

      weekCounts[weekKey] = (weekCounts[weekKey] || 0) + 1;
    });

    // Convert to array and sort by date
    return Object.entries(weekCounts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [powerProfiles]);

  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "Statistics", to: "/statistics" },
          { label: "Weekly contributions" },
        ]}
      />
      <DirectoryHeader
        title="Weekly contributions"
        summary="Profiles in the current library, grouped by the week they were added (Monday to Sunday, UTC)."
      />
      {weeklyData.length > 0 ? (
        <TimeSeriesChart
          series={weeklyData}
          label="New profiles"
          chartType="bar"
          grouping={Grouping.Week}
          height={400}
        />
      ) : (
        <Typography variant="body1">No profiles to show.</Typography>
      )}
    </>
  );
};
