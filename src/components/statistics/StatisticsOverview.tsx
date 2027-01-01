import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import GitHubIcon from "@mui/icons-material/GitHub";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";

import { ReportDirectory } from "../shared/directory/ReportDirectory";
import { ReportHeader } from "../shared/directory/ReportHeader";

import { ProjectMetrics } from "./ProjectMetrics";

const reports = [
  {
    title: "Project growth",
    description: "Follow library coverage and Marketplace installations over time.",
    path: "/statistics/growth",
    icon: TrendingUpIcon,
  },
  {
    title: "Library coverage",
    description: "Compare brands, device types and calculation strategies.",
    path: "/statistics/coverage",
    icon: CategoryOutlinedIcon,
  },
  {
    title: "Profile contributions",
    description: "See who contributed profiles and when they were added.",
    path: "/statistics/contributions",
    icon: GroupOutlinedIcon,
  },
  {
    title: "GitHub activity",
    description: "Explore pull requests, releases and the community behind Powercalc.",
    path: "/statistics/activity",
    icon: GitHubIcon,
  },
];

export const StatisticsOverview = ({ today }: { today: Date }) => {
  return (
    <>
      <ReportHeader
        section="statistics"
        overview
        title="Project statistics"
        summary="Contributors are credited on library profiles. Trends show changes over the last 90 complete days."
      />
      <ProjectMetrics today={today} />
      <ReportDirectory reports={reports} />
    </>
  );
};
