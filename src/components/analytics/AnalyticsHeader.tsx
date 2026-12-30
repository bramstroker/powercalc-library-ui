import { Link, Typography } from "@mui/material";
import type { ReactNode } from "react";

import { useSummary } from "../../hooks/useSummary";
import type { BreadcrumbItem } from "../../seo/breadcrumbs";
import { plural } from "../../utils/plural";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";

interface AnalyticsHeaderProps {
  title: string;
  description: string;
  breadcrumbItems: BreadcrumbItem[];
  filterSection?: ReactNode;
  showSampleSize?: boolean;
}

export const AnalyticsHeader = ({
  title,
  description,
  breadcrumbItems,
  filterSection,
  showSampleSize = true,
}: AnalyticsHeaderProps) => {
  const { data } = useSummary();
  return (
    <>
      <PageBreadcrumbs items={breadcrumbItems} />
      <DirectoryHeader
        title={title}
        actions={filterSection}
        summary={
          <>
            {description}
            <Typography component="span" variant="caption" sx={{ display: "block", mt: 0.5 }}>
              {showSampleSize
                ? `Current sample · ${plural(data.sampled_installations, "installation")}`
                : "Current sample · Installations"}{" "}
              reporting on at least two days.{" "}
              <Link
                href="https://docs.powercalc.nl/misc/analytics/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Learn how to opt in
              </Link>
            </Typography>
          </>
        }
      />
    </>
  );
};
