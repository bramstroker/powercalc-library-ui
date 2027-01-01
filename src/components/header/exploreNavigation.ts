import AnalyticsOutlinedIcon from "@mui/icons-material/AnalyticsOutlined";
import BarChartIcon from "@mui/icons-material/BarChart";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";
import FactoryOutlinedIcon from "@mui/icons-material/FactoryOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LibraryAddOutlinedIcon from "@mui/icons-material/LibraryAddOutlined";
import LibraryBooksOutlinedIcon from "@mui/icons-material/LibraryBooksOutlined";
import NewReleasesOutlinedIcon from "@mui/icons-material/NewReleasesOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import TableChartIcon from "@mui/icons-material/TableChart";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import type { ElementType } from "react";

import { QUICK_START_URL } from "../../config/site";

export type ExploreNavigationItem = {
  label: string;
  path: string;
  icon: ElementType;
};

export type ExploreNavigationSection = {
  label: string;
  items: ExploreNavigationItem[];
};

export const EXPLORE_NAVIGATION: ExploreNavigationSection[] = [
  {
    label: "Find a device",
    items: [
      { label: "Browse profiles", path: "/", icon: LibraryBooksOutlinedIcon },
      { label: "Manufacturers", path: "/manufacturers", icon: FactoryOutlinedIcon },
      { label: "Device types", path: "/device-types", icon: CategoryOutlinedIcon },
      { label: "Compare devices", path: "/compare", icon: TableChartIcon },
    ],
  },
  {
    label: "Data & research",
    items: [
      { label: "Research", path: "/research", icon: ScienceOutlinedIcon },
      { label: "Library statistics", path: "/statistics", icon: BarChartIcon },
      { label: "Usage analytics", path: "/analytics", icon: AnalyticsOutlinedIcon },
    ],
  },
  {
    label: "Community",
    items: [
      { label: "Contributors", path: "/contributors", icon: GroupOutlinedIcon },
      { label: "Contribute", path: "/contribute", icon: LibraryAddOutlinedIcon },
      { label: "What's new", path: "/whats-new", icon: NewReleasesOutlinedIcon },
    ],
  },
  {
    label: "Help",
    items: [
      { label: "Quick Start", path: QUICK_START_URL, icon: OpenInNewIcon },
      { label: "Measurement quality", path: "/measurement-quality", icon: VerifiedOutlinedIcon },
      { label: "Developers", path: "/developers", icon: CodeOutlinedIcon },
      { label: "About", path: "/about", icon: InfoOutlinedIcon },
    ],
  },
];

export const exploreCurrent = (pathname: string, path: string) => {
  const current = pathname.replace(/\/+$/u, "") || "/";
  if (current === path) return "page";
  if (path === "/") return current.startsWith("/profiles/") ? "location" : undefined;
  if (path === "/developers" && current === "/style-guide") return "location";
  return current.startsWith(path + "/") ? "location" : undefined;
};
