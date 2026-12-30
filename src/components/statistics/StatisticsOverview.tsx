import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import ElectricalServicesOutlinedIcon from "@mui/icons-material/ElectricalServicesOutlined";
import FactoryOutlinedIcon from "@mui/icons-material/FactoryOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import LibraryBooksOutlinedIcon from "@mui/icons-material/LibraryBooksOutlined";

import { useLibrary } from "../../context/LibraryContext";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { ReportDirectory } from "../shared/directory/ReportDirectory";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";

const reports = [
  {
    title: "Top manufacturers",
    description: "Which brands have the most profiles?",
    path: "/statistics/top-manufacturers",
    icon: FactoryOutlinedIcon,
  },
  {
    title: "Top device types",
    description: "Compare profile counts by device type.",
    path: "/statistics/top-device-types",
    icon: CategoryOutlinedIcon,
  },
  {
    title: "Top contributors",
    description: "How many profiles credit each contributor?",
    path: "/statistics/top-contributors",
    icon: GroupOutlinedIcon,
  },
  {
    title: "Most-used power meters",
    description: "Compare the meters used to measure profiles.",
    path: "/statistics/top-measure-devices",
    icon: ElectricalServicesOutlinedIcon,
  },
  {
    title: "Weekly contributions",
    description: "See how many profiles were added each week.",
    path: "/statistics/weekly-contributions",
    icon: CalendarMonthOutlinedIcon,
  },
];

export const StatisticsOverview = () => {
  const { total, manufacturers } = useLibrary();
  return (
    <>
      <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "Statistics" }]} />
      <DirectoryHeader
        title="Library statistics"
        summary="Explore the devices in the library and the people who measured them."
      />
      <ReportDirectory
        metrics={[
          { icon: LibraryBooksOutlinedIcon, value: total, label: "Profiles" },
          {
            icon: FactoryOutlinedIcon,
            value: Object.keys(manufacturers).length,
            label: "Manufacturers",
          },
        ]}
        reports={reports}
      />
    </>
  );
};
