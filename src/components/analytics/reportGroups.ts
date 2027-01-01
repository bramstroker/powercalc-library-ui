type Page = { label: string; to: string };
type Group = { title: string; description: string; pages: [Page, ...Page[]] };
const group = (report: Group) => ({ ...report, path: report.pages[0].to });

export const reportGroups = {
  installations: group({
    description: "Explore versions, configuration, locations and usage trends.",
    title: "Installations",
    pages: [
      { label: "Overview", to: "/analytics/installations" },
      { label: "Trends", to: "/analytics/time-series" },
    ],
  }),
  sensors: group({
    description: "Explore device types, strategies, source integrations and group sizes.",
    title: "Sensor usage",
    pages: [
      { label: "Categories", to: "/analytics/sensor-dimensions" },
      { label: "Group sizes", to: "/analytics/group-sizes" },
    ],
  }),
  profiles: group({
    description: "Compare profile usage, missing models and automatic discovery.",
    title: "Profiles & discovery",
    pages: [
      { label: "Profile usage", to: "/analytics/profiles" },
      { label: "Missing profiles", to: "/analytics/profiles?view=missing" },
      { label: "Discovery", to: "/analytics/discovery" },
    ],
  }),
} as const;
