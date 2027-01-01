import BarChartIcon from "@mui/icons-material/BarChart";
import HealthAndSafetyOutlinedIcon from "@mui/icons-material/HealthAndSafetyOutlined";
import TableChartIcon from "@mui/icons-material/TableChart";
import TimelineIcon from "@mui/icons-material/Timeline";

import { useSummary } from "../../hooks/useSummary";
import { ReportDirectory } from "../shared/directory/ReportDirectory";

import { AnalyticsHeader } from "./AnalyticsHeader";
import { InstallationMetrics } from "./InstallationMetrics";
import { reportGroups } from "./reportGroups";

const reports = [
  {
    ...reportGroups.sensors,
    icon: BarChartIcon,
  },
  {
    ...reportGroups.installations,
    icon: TimelineIcon,
  },
  {
    ...reportGroups.profiles,
    icon: TableChartIcon,
  },
  {
    title: "Sensor health",
    description: "Check sensor and source states, setup issues, repairs and downloads.",
    path: "/analytics/sensor-health",
    icon: HealthAndSafetyOutlinedIcon,
  },
];

export const AnalyticsOverview = () => {
  const { data } = useSummary();
  return (
    <>
      <AnalyticsHeader
        title="Usage analytics"
        description="Explore how people use Powercalc in Home Assistant."
        overview
        showSampleSize={false}
      />
      <InstallationMetrics summary={data} />
      <ReportDirectory reports={reports} />
    </>
  );
};
