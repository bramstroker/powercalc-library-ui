import BarChartIcon from "@mui/icons-material/BarChart";
import HealthAndSafetyOutlinedIcon from "@mui/icons-material/HealthAndSafetyOutlined";
import InsertChartOutlinedIcon from "@mui/icons-material/InsertChartOutlined";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import RadarIcon from "@mui/icons-material/Radar";
import TableChartIcon from "@mui/icons-material/TableChart";
import TimelineIcon from "@mui/icons-material/Timeline";

import { useHydrated } from "../../hooks/useHydratedSearchParams";
import { useSummary } from "../../hooks/useSummary";
import { ReportDirectory } from "../shared/directory/ReportDirectory";

import { AnalyticsHeader } from "./AnalyticsHeader";
import { AnalyticsInsights } from "./AnalyticsInsights";
import { InstallationMetrics } from "./InstallationMetrics";

const reports = [
  {
    title: "Sensor usage",
    description: "Compare device types, strategies, source integrations and setup methods.",
    path: "/analytics/sensor-dimensions",
    icon: BarChartIcon,
  },
  {
    title: "Installation statistics",
    description: "Explore countries, languages, software versions and feature adoption.",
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
  {
    title: "Discovery",
    description: "See which candidates match a profile and where discovery stops.",
    path: "/analytics/discovery",
    icon: RadarIcon,
  },
  {
    title: "Sensor health",
    description: "Check sensor and source states, setup issues, repairs and downloads.",
    path: "/analytics/sensor-health",
    icon: HealthAndSafetyOutlinedIcon,
  },
  {
    title: "Group sizes",
    description: "See how many sensors people include in a group.",
    path: "/analytics/group-sizes",
    icon: InsertChartOutlinedIcon,
  },
];

export const AnalyticsOverview = () => {
  const { data } = useSummary();
  const hydrated = useHydrated();
  return (
    <>
      <AnalyticsHeader
        title="Usage analytics"
        description="Explore how people use Powercalc in Home Assistant."
        breadcrumbItems={[{ label: "Home", to: "/" }, { label: "Analytics" }]}
        showSampleSize={false}
      />
      <InstallationMetrics summary={data} />
      {hydrated && <AnalyticsInsights />}
      <ReportDirectory reports={reports} />
    </>
  );
};
