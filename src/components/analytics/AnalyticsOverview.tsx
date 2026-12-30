import BarChartIcon from "@mui/icons-material/BarChart";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import SensorsIcon from "@mui/icons-material/Sensors";
import TableChartIcon from "@mui/icons-material/TableChart";
import TimelineIcon from "@mui/icons-material/Timeline";

import { useSummary } from "../../hooks/useSummary";
import { ReportDirectory } from "../shared/directory/ReportDirectory";

import { AnalyticsHeader } from "./AnalyticsHeader";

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
    description: "Which profiles do installations use most?",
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
        description="See how participating Home Assistant installations use Powercalc."
        breadcrumbItems={[{ label: "Home", to: "/" }, { label: "Analytics" }]}
        showSampleSize={false}
      />
      <ReportDirectory
        metrics={[
          { icon: HomeOutlinedIcon, value: data.sampled_installations, label: "Installations" },
          { icon: SensorsIcon, value: data.total_sensors, label: "Sensors" },
        ]}
        reports={reports}
      />
    </>
  );
};
