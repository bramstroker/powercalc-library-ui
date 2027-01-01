import type { ComponentProps } from "react";

import { PageBreadcrumbs, type BreadcrumbItem } from "../PageBreadcrumbs";

import { DirectoryHeader } from "./DirectoryHeader";

const sections = {
  analytics: { label: "Analytics", to: "/analytics" },
  statistics: { label: "Statistics", to: "/statistics" },
};

type Props = ComponentProps<typeof DirectoryHeader> & {
  section: keyof typeof sections;
  overview?: boolean;
  parent?: BreadcrumbItem;
  breadcrumb?: string;
};

export const ReportHeader = ({ section, overview, parent, breadcrumb, ...header }: Props) => {
  const root = sections[section];
  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", to: "/" },
          ...(overview
            ? [{ label: root.label }]
            : [root, ...(parent ? [parent] : []), { label: breadcrumb ?? header.title }]),
        ]}
      />
      <DirectoryHeader {...header} />
    </>
  );
};
