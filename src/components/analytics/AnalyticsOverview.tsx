import BarChartIcon from "@mui/icons-material/BarChart";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import TableChartIcon from "@mui/icons-material/TableChart";
import TimelineIcon from "@mui/icons-material/Timeline";

import { useSummary } from "../../hooks/useSummary";
import { ReportDirectory } from "../shared/directory/ReportDirectory";

import { AnalyticsHeader } from "./AnalyticsHeader";
import { InstallationMetrics } from "./InstallationMetrics";

const reports = [
  {
    title: "Sensor usage",
    description: "Compare device types, strategies and setup methods.",
    path: "/analytics/sensor-dimensions",
    icon: BarChartIcon,
  },
  {
    title: "Installation statistics",
    description: "Explore countries and software versions.",
    path: "/analytics/installations",
    icon: TimelineIcon,
  },
  {
    title: "Profile usage",
    description: "Explore popular profiles and models without a matching profile.",
    path: "/analytics/profiles",
    icon: TableChartIcon,
  },
  {
    title: "Usage over time",
    description: "Track new installations, opt-ins and sensor changes.",
    path: "/analytics/time-series",
    icon: QueryStatsIcon,
  },
];

export const AnalyticsOverview = () => {
  const { data } = useSummary();
  return (
    <>
      <AnalyticsHeader
        title="Usage analytics"
        description="Explore how people use Powercalc in Home Assistant."
        breadcrumbItems={[{ label: "Home", to: "/" }, { label: "Analytics" }]}
        showSampleSize={false}
      />
      <InstallationMetrics summary={data} />
      <ReportDirectory reports={reports} />
    </>
  );
};
