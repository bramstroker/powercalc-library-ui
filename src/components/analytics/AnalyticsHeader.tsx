import { Typography, Box } from "@mui/material";
import Link from "@mui/material/Link";
import type { ReactNode } from "react";

import { useSummary } from "../../hooks/useSummary";
import type { BreadcrumbItem } from "../../seo/breadcrumbs";
import { plural } from "../../utils/plural";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";

interface AnalyticsHeaderProps {
  title: string;
  description: string;
  breadcrumbItems: BreadcrumbItem[];
  filterSection?: ReactNode;
}

export const AnalyticsHeader = ({
  title,
  description,
  breadcrumbItems,
  filterSection,
}: AnalyticsHeaderProps) => {
  const { data } = useSummary();

  return (
    <>
      <PageBreadcrumbs items={breadcrumbItems} />
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "flex-start" },
          gap: 2,
          mb: 4,
        }}
      >
        <Box>
          {title && (
            <Typography variant="h4" component="h1" gutterBottom>
              {title}
            </Typography>
          )}

          {description && (
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {description}
            </Typography>
          )}

          <Typography variant="caption" color="text.secondary">
            Current sample · {plural(data.sampled_installations, "installation")} reporting on at
            least two days.{" "}
            <Link
              href="https://docs.powercalc.nl/misc/analytics/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Learn how to opt in
            </Link>
          </Typography>
        </Box>

        {filterSection}
      </Box>
    </>
  );
};
